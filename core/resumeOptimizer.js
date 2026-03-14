/**
 * 简历优化器 - 核心引擎
 * 使用策略模式 + 工厂模式
 */

const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');

const CONFIG = {
  APP_ID: "cli_a9384fde64389bc0",
  APP_SECRET: "fqc0Q1NjUcQ4Bru2oOZ9UfYgQcx4dCut",
  USER_OPEN_ID: "ou_1822632f248f6ab53879cb33f87eba9f",
  DEEPSEEK_API_KEY: "sk-39ea1e7c070347979f1c3182b451e9c4",
  DEEPSEEK_BASE_URL: "https://api.deepseek.com",
  PDFTEXTRACTOR: "/home/xiaoyang/py-tests/tools/extract_pdf.py"
};

/**
 * 简历优化器类
 */
class ResumeOptimizer {
  constructor(templateId = 1, industry = 'IT') {
    const templates = require('../utils/templates');
    const industries = require('../utils/industries');
    
    this.template = templates[templateId] || templates[1];
    this.industry = industries[industry.toUpperCase()] || industries['IT'];
  }

  // 提取文件内容
  extractContent(filePath) {
    if (!filePath || !fs.existsSync(filePath)) return null;
    
    const ext = require('path').extname(filePath).toLowerCase();
    
    if (ext === '.txt' || ext === '.md') {
      return fs.readFileSync(filePath, 'utf8');
    }
    
    if (ext === '.pdf') {
      try {
        return execSync(`python3 ${CONFIG.PDFTEXTRACTOR} "${filePath}" 2>/dev/null`, {
          encoding: 'utf8', maxBuffer: 10 * 1024 * 1024
        }).trim();
      } catch { return null; }
    }
    
    if (ext === '.docx') {
      try {
        const script = `import docx;doc=docx.Document("${filePath.replace(/\\/g,'\\\\')}");""".join([p.text for p in doc.paragraphs])`;
        return execSync(`python3 -c "${script}"`, { encoding: 'utf8' }).trim();
      } catch { return null; }
    }
    
    return null;
  }

  // 调用DeepSeek优化
  async optimize(text) {
    const industryPrompt = this.industry.prompt;
    
    const prompt = `${industryPrompt}

请优化以下简历内容。

## 重要要求
1. 项目经验必须非常详细，每个项目至少300字
2. 包含：项目背景、技术栈、具体工作内容、成果（用数据量化）
3. 工作经历也要详细展开，用数据说话
4. 个人优势要突出核心竞争力

## 输出格式（JSON）
{
  "basic": {"name": "", "title": "", "email": "", "phone": "", "location": ""},
  "summary": "个人优势（2-3句）",
  "education": [{"school": "", "degree": "", "period": "", "description": ""}],
  "work": [{"company": "", "position": "", "period": "", "highlights": ["", ""]}],
  "projects": [{"name": "", "role": "", "period": "", "description": ""}],
  "skills": {"professional": [], "tools": []}
}

注意：不要出现"AI"、"优化"等字样。

简历内容：
${text}`;

    try {
      const response = await fetch(`${CONFIG.DEEPSEEK_BASE_URL}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${CONFIG.DEEPSEEK_API_KEY}`
        },
        body: JSON.stringify({
          model: "deepseek-chat",
          messages: [
            { role: "system", content: "你是一个专业的简历优化师。" },
            { role: "user", content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 8000
        })
      });
      
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '';
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      return jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    } catch (e) {
      console.error("优化失败:", e.message);
      return null;
    }
  }

  // 生成HTML
  generateHTML(data) {
    const t = this.template;
    const safeGet = (obj, path, def = '') => path.split('.').reduce((o, k) => (o && o[k] !== undefined) ? o[k] : def, obj);
    
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>简历 - ${safeGet(data, 'basic.name', '简历')}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: "PingFang SC", "Microsoft YaHei", sans-serif; font-size: 10pt; line-height: 1.7; color: ${t.colors.text}; }
    .page { width: 210mm; min-height: 297mm; padding: 18mm 20mm; margin: 0 auto; background: #fff; page-break-after: always; }
    .page:last-child { page-break-after: avoid; }
    .cover { display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100%; background: ${t.header}; color: #fff; text-align: center; }
    .cover .name { font-size: 44pt; font-weight: 700; margin-bottom: 15px; letter-spacing: 6px; }
    .cover .title { font-size: 20pt; margin-bottom: 40px; opacity: 0.95; }
    .cover .divider { width: 60px; height: 2px; background: rgba(255,255,255,0.6); margin: 25px 0; }
    .cover .info { font-size: 11pt; opacity: 0.85; line-height: 2.2; }
    h1 { font-size: 16pt; color: ${t.colors.primary}; border-bottom: ${t.border}; padding-bottom: 8px; margin: 25px 0 18px; }
    h2 { font-size: 12pt; color: ${t.colors.secondary}; margin: 18px 0 10px; }
    p { margin-bottom: 6px; }
    ul { margin-left: 18px; }
    li { margin-bottom: 4px; }
    .summary { background: ${t.colors.bg}; padding: 15px 18px; border-left: 4px solid ${t.colors.primary}; margin-bottom: 20px; line-height: 1.8; }
    .work-item { margin-bottom: 22px; padding: 14px; background: ${t.colors.bg}; border-left: 3px solid ${t.colors.primary}; }
    .work-header { display: flex; justify-content: space-between; margin-bottom: 10px; }
    .work-header .company { font-weight: 600; font-size: 11pt; }
    .work-header .period { color: #666; font-size: 9pt; }
    .work-position { color: ${t.colors.secondary}; margin-bottom: 8px; font-size: 10pt; }
    .work-highlights li { margin-bottom: 4px; font-size: 9.5pt; }
    .project-item { margin-bottom: 22px; padding: 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 4px; }
    .project-header { display: flex; justify-content: space-between; margin-bottom: 10px; }
    .project-header .name { font-weight: 600; font-size: 11pt; }
    .project-header .period { color: #666; font-size: 9pt; }
    .project-role { color: ${t.colors.secondary}; font-size: 9.5pt; margin-bottom: 8px; }
    .project-desc { font-size: 9.5pt; line-height: 1.8; color: #444; }
    .skills-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .skill-category { padding: 12px; background: ${t.colors.bg}; border-radius: 4px; }
    .skill-category h3 { color: ${t.colors.primary}; margin-bottom: 8px; font-size: 10pt; }
    .skill-tags { display: flex; flex-wrap: wrap; gap: 6px; }
    .skill-tag { padding: 3px 10px; background: #e2e8f0; border-radius: 3px; font-size: 8.5pt; }
    .edu-item { margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px solid #eee; }
    .edu-header { display: flex; justify-content: space-between; }
    .edu-header .school { font-weight: 600; }
    .edu-header .period { color: #666; font-size: 9pt; }
    .edu-degree { color: ${t.colors.secondary}; font-size: 10pt; }
    .page-number { text-align: center; color: #999; font-size: 8pt; margin-top: 12px; }
  </style>
</head>

<div class="page cover">
  <div class="name">${safeGet(data, 'basic.name', '简历')}</div>
  <div class="title">${safeGet(data, 'basic.title', '个人简历')}</div>
  <div class="divider"></div>
  <div class="info">
    ${safeGet(data, 'basic.email') ? `<div>📧 ${safeGet(data, 'basic.email')}</div>` : ''}
    ${safeGet(data, 'basic.phone') ? `<div>📱 ${safeGet(data, 'basic.phone')}</div>` : ''}
    ${safeGet(data, 'basic.location') ? `<div>📍 ${safeGet(data, 'basic.location')}</div>` : ''}
  </div>
</div>

<div class="page">
  ${safeGet(data, 'summary') ? `<h1>个人优势</h1><div class="summary">${safeGet(data, 'summary')}</div>` : ''}
  <h1>工作经历</h1>
  ${(safeGet(data, 'work') || []).map(w => `
  <div class="work-item">
    <div class="work-header"><span class="company">${w.company || ''}</span><span class="period">${w.period || ''}</span></div>
    <div class="work-position">${w.position || ''}</div>
    <ul class="work-highlights">${(w.highlights || []).map(h => `<li>${h}</li>`).join('')}</ul>
  </div>`).join('')}
  <div class="page-number">2 / 4</div>
</div>

<div class="page">
  <h1>项目经验</h1>
  ${(safeGet(data, 'projects') || []).map(p => `
  <div class="project-item">
    <div class="project-header"><span class="name">${p.name || ''}</span><span class="period">${p.period || ''}</span></div>
    ${p.role ? `<div class="project-role">担任角色：${p.role}</div>` : ''}
    <div class="project-desc">${p.description ? p.description.split('\n').map(t => `<p>${t}</p>`).join('') : ''}</div>
  </div>`).join('')}
  <div class="page-number">3 / 4</div>
</div>

<div class="page">
  <h1>教育经历</h1>
  ${(safeGet(data, 'education') || []).map(e => `
  <div class="edu-item">
    <div class="edu-header"><span class="school">${e.school || ''}</span><span class="period">${e.period || ''}</span></div>
    <div class="edu-degree">${e.degree || ''}</div>
    ${e.description ? `<p>${e.description}</p>` : ''}
  </div>`).join('')}
  
  <h1>专业技能</h1>
  <div class="skills-grid">
    ${safeGet(data, 'skills.professional') ? `<div class="skill-category"><h3>专业技能</h3><div class="skill-tags">${(safeGet(data, 'skills.professional') || []).map(s => `<span class="skill-tag">${s}</span>`).join('')}</div></div>` : ''}
    ${safeGet(data, 'skills.tools') ? `<div class="skill-category"><h3>工具/其他</h3><div class="skill-tags">${(safeGet(data, 'skills.tools') || []).map(s => `<span class="skill-tag">${s}</span>`).join('')}</div></div>` : ''}
  </div>
  <div style="margin-top: 50px; text-align: center; color: #999; font-size: 9pt;"><p>—— ${t.name}模板 ——</p></div>
  <div class="page-number">4 / 4</div>
</div>
</body>
</html>`;
  }

  // 生成PDF
  async generatePDF(html, isPreview = false) {
    const browser = await chromium.launch({
      executablePath: '/usr/bin/google-chrome-stable',
      args: ['--no-sandbox', '--disable-dev-shm-usage']
    });
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);
    
    const pdfPath = isPreview ? '/tmp/resume_preview.pdf' : '/tmp/resume_final.pdf';
    await page.pdf({ path: pdfPath, format: 'A4', printBackground: true, margin: { top: 0, bottom: 0, left: 0, right: 0 } });
    await browser.close();
    return pdfPath;
  }

  // 生成预览图
  async generatePreview(data) {
    const html = this.generateHTML(data);
    const browser = await chromium.launch({
      executablePath: '/usr/bin/google-chrome-stable',
      args: ['--no-sandbox', '--disable-dev-shm-usage']
    });
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);
    
    const previewPath = '/tmp/resume_preview.png';
    await page.screenshot({ path: previewPath, fullPage: true });
    await browser.close();
    return previewPath;
  }

  // 发送飞书
  async sendToFeishu(filePath, fileName) {
    const tokenResp = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ app_id: CONFIG.APP_ID, app_secret: CONFIG.APP_SECRET })
    });
    const { tenant_access_token: token } = await tokenResp.json();
    
    const formData = new FormData();
    formData.append('file_type', 'stream');
    formData.append('file_name', fileName);
    formData.append('file', new Blob([fs.readFileSync(filePath)]), fileName);
    
    const uploadResp = await fetch('https://open.feishu.cn/open-apis/im/v1/files', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    });
    const { file_key } = await uploadResp.json();
    
    await fetch('https://open.feishu.cn/open-apis/im/v1/messages?receive_id_type=open_id', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ receive_id: CONFIG.USER_OPEN_ID, msg_type: 'file', content: JSON.stringify({ file_key }) })
    });
  }

  // 发送图片到飞书
  async sendImageToFeishu(imagePath) {
    const tokenResp = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ app_id: CONFIG.APP_ID, app_secret: CONFIG.APP_SECRET })
    });
    const { tenant_access_token: token } = await tokenResp.json();
    
    const formData = new FormData();
    formData.append('image_type', 'message');
    formData.append('image', fs.createReadStream(imagePath));
    
    const uploadResp = await fetch('https://open.feishu.cn/open-apis/im/v1/images', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    });
    const { image_key } = await uploadResp.json();
    
    await fetch('https://open.feishu.cn/open-apis/im/v1/messages?receive_id_type=open_id', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ receive_id: CONFIG.USER_OPEN_ID, msg_type: 'image', content: JSON.stringify({ image_key }) })
    });
  }

  // 执行优化流程（带预览）
  async runWithPreview(content) {
    console.log("🧠 开始AI优化...");
    const data = await this.optimize(content);
    if (!data) throw new Error('AI优化失败');
    
    console.log("🖼️ 生成预览...");
    const previewPath = await this.generatePreview(data);
    
    console.log("📤 发送预览图...");
    await this.sendImageToFeishu(previewPath);
    
    return { 
      success: true, 
      name: data.basic?.name || '用户',
      data 
    };
  }

  // 确认后生成正式PDF
  async confirmAndGenerate(data) {
    console.log("📄 生成正式PDF...");
    const html = this.generateHTML(data);
    const pdfPath = await this.generatePDF(html, false);
    
    console.log("📤 发送PDF...");
    await this.sendToFeishu(pdfPath, `${this.template.name}简历.pdf`);
    
    return { success: true };
  }
}

module.exports = { ResumeOptimizer };
