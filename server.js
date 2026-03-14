/**
 * Express 服务器
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const { ConfigManager } = require('./src/patterns/singleton/ConfigManager');
const { DatabaseService } = require('./src/services/DatabaseService');
const { AIService } = require('./src/services/AIService');
const { PDFService } = require('./src/services/PDFService');
const { FileService } = require('./src/services/FileService');
const { StrategyContext } = require('./src/patterns/strategy/StrategyContext');
const { EventManager, EVENTS } = require('./src/patterns/observer/EventManager');
const { TemplateFactory } = require('./src/patterns/factory/TemplateFactory');

const app = express();
const config = new ConfigManager();
const db = new DatabaseService();
const aiService = new AIService();
const pdfService = new PDFService();
const fileService = new FileService();
const templateFactory = new TemplateFactory();
const eventManager = new EventManager();

// 中间件
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'web/dist')));

// 文件上传
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

// ===== API 路由 =====

// 获取配置
app.get('/api/config', (req, res) => {
  res.json({
    ai: { provider: config.get('ai.provider'), model: config.get('ai.model') },
    server: config.get('server')
  });
});

// 更新配置
app.post('/api/config', (req, res) => {
  const { ai, server } = req.body;
  if (ai?.apiKey) config.set('ai.apiKey', ai.apiKey);
  if (server?.port) config.set('server.port', server.port);
  res.json({ success: true });
});

// 获取模板列表
app.get('/api/templates', (req, res) => {
  res.json(templateFactory.getList());
});

// 获取单个模板
app.get('/api/templates/:id', (req, res) => {
  const template = templateFactory.getById(parseInt(req.params.id));
  res.json(template);
});

// 获取行业列表
app.get('/api/industries', (req, res) => {
  const industries = require('./src/utils/industries');
  res.json(Object.entries(industries).map(([key, val]) => ({
    id: key,
    name: val.name,
    keywords: val.keywords
  })));
});

// 简历优化
app.post('/api/resume/optimize', async (req, res) => {
  try {
    const { content, templateId, industry } = req.body;
    
    if (!content || content.length < 20) {
      return res.status(400).json({ error: '内容不足20字' });
    }

    eventManager.emit(EVENTS.RESUME_OPTIMIZE_START, { content: content.substring(0, 100) });

    // 使用策略模式
    const result = await StrategyContext.quickOptimize(content, { templateId, industry });
    
    // 保存到数据库
    const resumeId = await db.createResume({
      name: result.data.basic?.name || '未命名',
      title: result.data.basic?.title || '',
      content,
      optimizedContent: JSON.stringify(result.data),
      templateId: templateId || 1,
      industry: industry || 'IT',
      status: 'optimized'
    });

    await db.recordAction('optimize', resumeId);
    eventManager.emit(EVENTS.RESUME_OPTIMIZE_COMPLETE, { resumeId });

    res.json({ success: true, resumeId, data: result.data });
  } catch (e) {
    eventManager.emit(EVENTS.RESUME_OPTIMIZE_ERROR, { error: e.message });
    res.status(500).json({ error: e.message });
  }
});

// 简历诊断
app.post('/api/resume/diagnose', async (req, res) => {
  try {
    const { content, industry } = req.body;
    
    if (!content || content.length < 20) {
      return res.status(400).json({ error: '内容不足20字' });
    }

    eventManager.emit(EVENTS.RESUME_DIAGNOSE_START, { content: content.substring(0, 100) });

    // 使用策略模式
    const result = await StrategyContext.quickDiagnose(content, { industry });

    // 保存到数据库
    const resumeId = await db.createResume({
      name: result.data.basic?.name || '诊断',
      content,
      industry: industry || 'IT',
      status: 'diagnosed'
    });

    await db.addDiagnosis({
      resumeId,
      content: JSON.stringify(result.data),
      score: result.data.score,
      suggestions: result.data.suggestions
    });

    await db.recordAction('diagnose', resumeId);
    eventManager.emit(EVENTS.RESUME_DIAGNOSE_COMPLETE, { resumeId });

    res.json({ success: true, resumeId, data: result.data });
  } catch (e) {
    eventManager.emit(EVENTS.RESUME_DIAGNOSE_ERROR, { error: e.message });
    res.status(500).json({ error: e.message });
  }
});

// 生成 PDF
app.post('/api/resume/:id/pdf', async (req, res) => {
  try {
    const resume = await db.getResume(parseInt(req.params.id));
    if (!resume) {
      return res.status(404).json({ error: '简历不存在' });
    }

    const optimizedContent = JSON.parse(resume.optimized_content || '{}');
    const html = pdfService.generateHTML(optimizedContent, resume.template_id);
    
    const filename = `resume_${resume.id}_${Date.now()}.pdf`;
    const outputPath = path.join(__dirname, config.get('file.outputDir'), filename);
    
    await pdfService.generatePDF(html, outputPath);
    
    // 返回文件
    res.download(outputPath, filename, (err) => {
      if (err) console.error('下载错误:', err);
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 获取预览图
app.post('/api/resume/preview', async (req, res) => {
  try {
    const { data, templateId } = req.body;
    const html = pdfService.generateHTML(data, templateId);
    
    const previewPath = `/tmp/resume_preview_${Date.now()}.png`;
    await pdfService.generatePreview(html, previewPath);
    
    res.download(previewPath, 'preview.png', (err) => {
      if (err) console.error('预览错误:', err);
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 获取历史记录
app.get('/api/resumes', async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;
  const resumes = await db.getAllResumes(parseInt(limit), parseInt(offset));
  res.json(resumes);
});

// 获取单个简历
app.get('/api/resumes/:id', async (req, res) => {
  const resume = await db.getResume(parseInt(req.params.id));
  if (!resume) {
    return res.status(404).json({ error: '简历不存在' });
  }
  res.json(resume);
});

// 删除简历
app.delete('/api/resumes/:id', async (req, res) => {
  await db.deleteResume(parseInt(req.params.id));
  res.json({ success: true });
});

// 获取统计
app.get('/api/stats', async (req, res) => {
  const stats = await db.getStats();
  res.json(stats);
});

// 文件上传
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请上传文件' });
    }
    
    const savedPath = fileService.saveUpload(req.file.buffer, req.file.originalname);
    const content = fileService.extractContent(savedPath);
    
    // 清理临时文件
    fileService.delete(savedPath);
    
    if (!content) {
      return res.status(400).json({ error: '无法读取文件内容' });
    }
    
    res.json({ success: true, content });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 前端路由 fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'web/dist/index.html'));
});

// 启动服务器
const PORT = config.get('server.port') || 3000;
app.listen(PORT, () => {
  console.log(`
🚀 Resume Tool v2.0 已启动
   本地: http://localhost:${PORT}
  `);
});
