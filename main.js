#!/usr/bin/env node
/**
 * 简历工具 - 优化版主入口
 * 支持多轮对话 + 功能选择 + 快捷命令
 */

const fs = require('fs');
const path = require('path');
const { ResumeOptimizer } = require('./core/resumeOptimizer');
const { ResumeDiagnoser } = require('./core/resumeDiagnoser');
const { stateManager, historyManager } = require('./utils/storage');
const templates = require('./utils/templates');
const industries = require('./utils/industries');

// ==================== 功能菜单 ====================
const FUNCTION_MENU = `🎯 简历工具

请选择功能：
1. 📄 优化简历 - 生成精美PDF（带预览确认）
2. 🔍 简历诊断 - 分析问题，给出诊断报告  
3. ⚡ 快速优化 - 直接生成PDF（跳过预览）
4. 📚 历史记录 - 查看优化/诊断历史
5. 📊 统计数据 - 查看使用统计

回复：1-5`;

// ==================== 模板选择菜单 ====================
const TEMPLATE_MENU = (industryName = 'IT') => `请选择：

📝 模板（1-8）：
1.经典商务 | 2.简约现代 | 3.科技蓝 | 4.稳重灰
5.活力橙 | 6.清新绿 | 7.豪华金 | 8.极简黑白

🏢 行业：${industryName}

回复格式：模板编号（如：3）
或直接回复"默认"使用：科技蓝 + IT`;

// ==================== 解析器 ====================
class ResumeParser {
  // 解析功能选择
  static parseFunction(text) {
    const map = {
      '1': 'optimize', '优化简历': 'optimize', '简历优化': 'optimize', '改简历': 'optimize',
      '2': 'diagnose', '诊断简历': 'diagnose', '分析简历': 'diagnose', '简历诊断': 'diagnose',
      '3': 'quick', '快速优化': 'quick', '快速': 'quick',
      '4': 'history', '历史': 'history', '历史记录': 'history',
      '5': 'stats', '统计': 'stats', '统计数据': 'stats'
    };
    return map[text] || null;
  }

  // 解析模板选择
  static parseTemplate(text) {
    // 纯数字
    if (/^\d+$/.test(text)) {
      const id = parseInt(text);
      if (id >= 1 && id <= 8) return id;
    }
    
    // 关键字匹配
    const keywordMap = {
      '经典': 1, '商务': 1,
      '简约': 2, '现代': 2,
      '科技': 3, '蓝': 3,
      '稳重': 4, '灰': 4,
      '活力': 5, '橙': 5,
      '清新': 6, '绿': 6,
      '豪华': 7, '金': 7,
      '极简': 8, '黑白': 8, '黑': 8,
      '默认': 3
    };
    
    for (const [key, id] of Object.entries(keywordMap)) {
      if (text.includes(key)) return id;
    }
    
    return null;
  }

  // 解析行业
  static parseIndustry(text) {
    for (const [key, ind] of Object.entries(industries)) {
      if (ind.keywords?.some(k => text.includes(k))) {
        return key;
      }
    }
    return 'IT'; // 默认
  }
}

// ==================== 主处理器 ====================
class ResumeHandler {
  constructor() {
    this.cache = new Map(); // 临时缓存数据
  }

  // 发送消息
  async sendMessage(text) {
    const { spawn } = require('child_process');
    
    const script = `
const fetch = require('node:fetch');
const FormData = require('form-data');

const APP_ID = "cli_a9384fde64389bc0";
const APP_SECRET = "fqc0Q1NjUcQ4Bru2oOZ9UfYgQcx4dCut";

(async () => {
  const tokenResp = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({app_id: APP_ID, app_secret: APP_SECRET})
  });
  const {tenant_access_token: token} = await tokenResp.json();

  await fetch('https://open.feishu.cn/open-apis/im/v1/messages?receive_id_type=open_id', {
    method: 'POST',
    headers: {'Authorization': \`Bearer \${token}\`, 'Content-Type': 'application/json'},
    body: JSON.stringify({
      receive_id: "ou_1822632f248f6ab53879cb33f87eba9f",
      msg_type: "text",
      content: JSON.stringify({text: \`${text.replace(/"/g, '\\"')}\`})
    })
  });
  console.log('OK');
})();
`;
    
    return new Promise((resolve) => {
      const child = spawn('node', ['-e', script], { cwd: '/home/xiaoyang/py-tests/tools/resume' });
      child.on('close', () => resolve());
    });
  }

  // 处理用户消息
  async handle(userId, message, attachments = []) {
    const state = stateManager.get(userId);
    
    // 触发关键词
    const triggerKeywords = ['简历', '优化', '诊断', '改简历', '分析'];
    const isTriggered = triggerKeywords.some(k => message.includes(k));
    
    // 功能选择
    if (!state && isTriggered) {
      stateManager.set(userId, { step: 'choose_function' });
      return FUNCTION_MENU;
    }
    
    // 选择功能
    if (state?.step === 'choose_function') {
      const func = ResumeParser.parseFunction(message);
      
      if (func === 'history') {
        return this.showHistory(userId);
      }
      if (func === 'stats') {
        return this.showStats(userId);
      }
      if (func === 'optimize' || func === 'quick' || func === 'diagnose') {
        stateManager.set(userId, { 
          step: func === 'diagnose' ? 'diagnose_wait_content' : 'choose_template',
          function: func,
          quick: func === 'quick'
        });
        return TEMPLATE_MENU();
      }
      return '请回复功能编号（1-5）';
    }
    
    // 选择模板
    if (state?.step === 'choose_template') {
      const templateId = ResumeParser.parseTemplate(message) || 3;
      const industry = ResumeParser.parseIndustry(message);
      const t = templates[templateId];
      const ind = industries[industry];
      
      stateManager.set(userId, {
        step: 'wait_content',
        function: state.function,
        template: templateId,
        industry: industry,
        templateName: t.name,
        industryName: ind.name,
        quick: state.quick
      });
      
      const quickTip = state.quick ? '\n⚡ 快速模式：直接生成PDF' : '\n📄 将先发送预览，确认后生成正式PDF';
      return `✅ 已选择：${t.name} + ${ind.name}${quickTip}\n\n请上传简历文件或粘贴简历文字`;
    }
    
    // 等待内容
    if (state?.step === 'wait_content' || state?.step === 'diagnose_wait_content') {
      let text = message;
      
      // 有附件
      if (attachments?.length > 0) {
        const opt = new ResumeOptimizer(1, 'IT');
        text = opt.extractContent(attachments[0]);
      }
      
      if (!text || text.length < 20) {
        return '请提供有效的简历内容（至少20字）';
      }
      
      this.cache.set(userId, { text, state: stateManager.get(userId) });
      stateManager.set(userId, { 
        step: 'wait_confirm',
        function: state.function,
        template: state.template,
        industry: state.industry,
        templateName: state.templateName,
        industryName: state.industryName,
        quick: state.quick
      });
      
      const confirmTip = state.quick ? '回复"开始"直接生成' : '回复"开始"确认生成预览';
      return `📝 已收到简历内容！\n${confirmTip}\n\n回复"重新选择"更换模板`;
    }
    
    // 等待确认
    if (state?.step === 'wait_confirm') {
      if (message === '开始' || message === '确认' || message === '生成') {
        return await this.execute(userId);
      } else if (message === '重新选择') {
        stateManager.set(userId, { step: 'choose_template' });
        return TEMPLATE_MENU();
      } else if (ResumeParser.parseTemplate(message)) {
        const templateId = ResumeParser.parseTemplate(message);
        const t = templates[templateId];
        
        const currentState = stateManager.get(userId);
        currentState.template = templateId;
        currentState.templateName = t.name;
        currentState.step = 'wait_content';
        stateManager.set(userId, currentState);
        
        return `✅ 已切换到：${t.name}\n\n请重新上传简历或粘贴文字`;
      }
      return '请回复"开始"确认，或"重新选择"更换模板';
    }
    
    return null;
  }

  // 执行处理
  async execute(userId) {
    const cached = this.cache.get(userId);
    const state = stateManager.get(userId);
    
    if (!cached || !state) {
      return '会话已过期，请重新开始';
    }
    
    const { text } = cached;
    const { function: func, template, industry, templateName, industryName, quick } = state;
    
    try {
      if (func === 'diagnose') {
        // 诊断
        const diag = new ResumeDiagnoser(industry);
        await diag.run(text);
        
        historyManager.add({
          userId,
          type: 'diagnose',
          name: '诊断报告'
        });
        
        stateManager.clear(userId);
        this.cache.delete(userId);
        
        return '✅ 简历诊断完成！诊断报告已发送给你！';
      } else {
        // 优化
        const opt = new ResumeOptimizer(template, industry);
        
        if (quick) {
          // 快速模式直接生成
          const data = await opt.optimize(text);
          await opt.confirmAndGenerate(data);
          
          historyManager.add({
            userId,
            type: 'optimize',
            template,
            industry,
            name: data?.basic?.name || '用户',
            templateName,
            industryName
          });
          
          stateManager.clear(userId);
          this.cache.delete(userId);
          
          return '✅ 简历优化完成！已发送PDF给你！';
        } else {
          // 带预览
          const result = await opt.runWithPreview(text);
          
          this.cache.set(userId, { ...cached, data: result.data, opt });
          
          stateManager.set(userId, { 
            ...state, 
            step: 'preview_confirm' 
          });
          
          return '✅ 预览已发送！\n\n回复"确认"生成正式PDF\n回复"重新选择"更换模板';
        }
      }
    } catch (e) {
      return `❌ 处理失败：${e.message}`;
    }
  }

  // 显示历史
  showHistory(userId) {
    const history = historyManager.getByUser(userId);
    if (!history.length) return '暂无历史记录';
    
    return '📚 历史记录：\n\n' + history.slice(0, 5).map((h, i) => 
      `${i+1}. ${h.type === 'optimize' ? '📄优化' : '🔍诊断'} - ${h.name || h.templateName || ''} (${new Date(h.createdAt).toLocaleDateString()})`
    ).join('\n');
  }

  // 显示统计
  showStats(userId) {
    const stats = historyManager.getStats(userId);
    return `📊 统计数据：

总记录：${stats.total}条
优化简历：${stats.optimize}次
诊断简历：${stats.diagnose}次`;
  }
}

// ==================== 导出 ====================
module.exports = { ResumeHandler, FUNCTION_MENU, TEMPLATE_MENU };

// 测试
if (require.main === module) {
  const h = new ResumeHandler();
  console.log('简历工具 v3.0 - 多轮对话版');
  console.log(FUNCTION_MENU);
}
