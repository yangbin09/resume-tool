/**
 * 简历诊断器
 * 分析简历问题，生成详细诊断报告
 */

const { chromium } = require('playwright');
const fs = require('fs');

const CONFIG = {
  APP_ID: "cli_a9384fde64389bc0",
  APP_SECRET: "fqc0Q1NjUcQ4Bru2oOZ9UfYgQcx4dCut",
  USER_OPEN_ID: "ou_1822632f248f6ab53879cb33f87eba9f",
  DEEPSEEK_API_KEY: "sk-39ea1e7c070347979f1c3182b451e9c4"
};

/**
 * 简历诊断器类
 */
class ResumeDiagnoser {
  constructor(industry = 'IT') {
    this.industry = industry;
  }

  // 诊断简历
  async diagnose(text) {
    const prompt = `你是一个资深HR和简历诊断专家。请仔细分析下面的简历，生成一份详细的诊断报告。

## 简历内容
${text}

## 诊断要求

请按以下格式生成详细的诊断报告（JSON）：

{
  "scores": {
    "completeness": {"score": 0-100, "comment": "评价"},
    "workQuality": {"score": 0-100, "comment": "评价"},
    "projectDisplay": {"score": 0-100, "comment": "评价"},
    "dataQuantization": {"score": 0-100, "comment": "评价"},
    "professionalExpression": {"score": 0-100, "comment": "评价"},
    "highlightDisplay": {"score": 0-100, "comment": "评价"},
    "totalScore": 0-100
  },
  "problems": {
    "basic": [{"issue": "问题描述", "severity": "P0/P1/P2", "suggestion": "修改建议"}],
    "work": [{"company": "公司名", "position": "职位", "issues": [{"issue": "问题", "severity": "P0/P1/P2", "suggestion": "建议"}]}],
    "projects": [{"name": "项目名", "issues": [{"issue": "问题", "severity": "P0/P1/P2", "suggestion": "建议", "current": "当前写法", "suggested": "建议写法"}]}],
    "skills": [{"issue": "问题", "severity": "P0/P1/P2", "suggestion": "建议"}],
    "education": [{"issue": "问题", "severity": "P0/P1/P2", "suggestion": "建议"}]
  },
  "suggestions": {
    "immediate": [{"content": "立即修改", "expectedImprovement": "+X分"}],
    "important": [{"content": "重要改进", "expectedImprovement": "+X分"}],
    "optimization": [{"content": "优化建议", "expectedImprovement": "+X分"}]
  },
  "matchAnalysis": {
    "targetPosition": "目标职位",
    "matchedSkills": ["技能1", "技能2"],
    "missingSkills": ["缺失技能1", "缺失技能2"],
    "matchScore": "0-100%"
  },
  "summary": "总体评价（2-3句话）"
}

## 评分标准
- P0（紧急）：严重影响面试机会，必须立即修改
- P1（重要）：影响面试效果，建议修改
- P2（优化）：可以改进，非必须

请生成JSON格式的诊断报告，确保：
1. 每个问题都要有具体描述和修改建议
2. 项目经验问题要给出当前写法和建议写法
3. 总分要客观公正
4. 建议要实用可执行`;

    try {
      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${CONFIG.DEEPSEEK_API_KEY}`
        },
        body: JSON.stringify({
          model: "deepseek-chat",
          messages: [
            { role: "system", content: "你是一个专业的简历诊断专家，擅长分析简历问题并给出详细建议。" },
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
      console.error("诊断失败:", e.message);
      return null;
    }
  }

  // 生成诊断报告HTML
  generateReport(data) {
    const s = data.scores || {};
    const p = data.problems || {};
    const sug = data.suggestions || {};
    const match = data.matchAnalysis || {};
    
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>简历诊断报告</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: "PingFang SC", "Microsoft YaHei", sans-serif; font-size: 11pt; line-height: 1.8; color: #333; background: #f5f5f5; }
    .page { width: 210mm; min-height: 297mm; padding: 20mm; margin: 20px auto; background: #fff; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    
    h1 { font-size: 24pt; color: #1a365d; text-align: center; margin-bottom: 10px; }
    h2 { font-size: 16pt; color: #2c5282; border-bottom: 2px solid #2c5282; padding-bottom: 8px; margin: 25px 0 15px; }
    h3 { font-size: 13pt; color: #333; margin: 15px 0 10px; }
    p { margin-bottom: 8px; }
    
    .header { text-align: center; margin-bottom: 30px; }
    .header .date { color: #666; font-size: 10pt; }
    
    .score-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin: 20px 0; }
    .score-item { background: #f8fafc; padding: 15px; border-radius: 8px; text-align: center; }
    .score-item .label { font-size: 10pt; color: #666; }
    .score-item .value { font-size: 28pt; font-weight: bold; color: #2c5282; }
    .score-item.total { background: linear-gradient(135deg, #2c5282, #1a365d); color: #fff; }
    .score-item.total .label { color: rgba(255,255,255,0.8); }
    
    .problem-section { margin: 15px 0; }
    .problem-item { padding: 12px; margin: 8px 0; border-left: 4px solid; border-radius: 0 4px 4px 0; }
    .problem-item.P0 { border-color: #e53e3e; background: #fff5f5; }
    .problem-item.P1 { border-color: #ed8936; background: #fffaf0; }
    .problem-item.P2 { border-color: #48bb78; background: #f0fff4; }
    .problem-item .issue { font-weight: 600; }
    .problem-item .severity { font-size: 9pt; color: #666; }
    .problem-item .suggestion { font-size: 10pt; color: #555; margin-top: 5px; }
    
    .suggestion-box { background: #f8fafc; padding: 15px; border-radius: 8px; margin: 10px 0; }
    .suggestion-box .priority { font-weight: bold; color: #2c5282; margin-bottom: 8px; }
    .suggestion-box li { margin: 5px 0; font-size: 10pt; }
    
    .match-table { width: 100%; border-collapse: collapse; margin: 10px 0; }
    .match-table th, .match-table td { padding: 8px; border: 1px solid #e2e8f0; text-align: left; font-size: 10pt; }
    .match-table th { background: #f8fafc; }
    .match-table .matched { color: #48bb78; }
    .match-table .missing { color: #e53e3e; }
    
    .summary-box { background: linear-gradient(135deg, #ebf8ff, #e6fffa); padding: 20px; border-radius: 8px; margin: 20px 0; }
    .summary-box p { font-size: 11pt; line-height: 2; }
    
    .footer { text-align: center; color: #999; font-size: 9pt; margin-top: 30px; padding-top: 15px; border-top: 1px solid #eee; }
  </style>
</head>

<div class="page">
  <div class="header">
    <h1>📋 简历诊断报告</h1>
    <p class="date">${new Date().toLocaleDateString('zh-CN')}</p>
  </div>

  <h2>一、整体评估</h2>
  <div class="score-grid">
    <div class="score-item"><div class="label">内容完整度</div><div class="value">${s.completeness?.score || '-'}</div></div>
    <div class="score-item"><div class="label">工作描述质量</div><div class="value">${s.workQuality?.score || '-'}</div></div>
    <div class="score-item"><div class="label">项目展示度</div><div class="value">${s.projectDisplay?.score || '-'}</div></div>
    <div class="score-item"><div class="label">数据量化程度</div><div class="value">${s.dataQuantization?.score || '-'}</div></div>
    <div class="score-item"><div class="label">专业表达力</div><div class="value">${s.professionalExpression?.score || '-'}</div></div>
    <div class="score-item"><div class="label">亮点突出度</div><div class="value">${s.highlightDisplay?.score || '-'}</div></div>
  </div>
  <div class="score-item total" style="padding: 20px;">
    <div class="label">综合得分</div>
    <div class="value" style="font-size: 36pt;">${s.totalScore || '-'}/100</div>
  </div>

  <h2>二、问题诊断</h2>
  ${p.basic?.length ? `<h3>📌 基本信息问题</h3>${p.basic.map(item => `<div class="problem-item ${item.severity}"><div class="issue">${item.issue}</div><div class="severity">${item.severity === 'P0' ? '🔴 紧急' : item.severity === 'P1' ? '🟡 重要' : '🟢 优化'}</div><div class="suggestion">💡 ${item.suggestion}</div></div>`).join('')}` : ''}
  ${p.work?.length ? `<h3>💼 工作经历问题</h3>${p.work.map(w => `<div class="problem-section"><p><strong>${w.company} - ${w.position}</strong></p>${w.issues.map(i => `<div class="problem-item ${i.severity}"><div class="issue">${i.issue}</div><div class="suggestion">💡 ${i.suggestion}</div></div>`).join('')}</div>`).join('')}` : ''}
  ${p.projects?.length ? `<h3>💻 项目经验问题</h3>${p.projects.map(proj => `<div class="problem-section"><p><strong>${proj.name}</strong></p>${proj.issues.map(i => `<div class="problem-item ${i.severity}"><div class="issue">${i.issue}</div>${i.current ? `<div style="font-size:9pt;color:#888;">当前：${i.current}</div>` : ''}${i.suggested ? `<div style="font-size:9pt;color:#48bb78;">建议：${i.suggested}</div>` : ''}<div class="suggestion">💡 ${i.suggestion}</div></div>`).join('')}</div>`).join('')}` : ''}
  ${p.skills?.length ? `<h3>🛠 专业技能问题</h3>${p.skills.map(item => `<div class="problem-item ${item.severity}"><div class="issue">${item.issue}</div><div class="suggestion">💡 ${item.suggestion}</div></div>`).join('')}` : ''}

  <h2>三、改进建议</h2>
  ${sug.immediate?.length ? `<div class="suggestion-box"><div class="priority">🔴 P0-立即修改（预计+20分）</div><ul>${sug.immediate.map(s => `<li>${s.content}</li>`).join('')}</ul></div>` : ''}
  ${sug.important?.length ? `<div class="suggestion-box"><div class="priority">🟡 P1-重要改进（预计+15分）</div><ul>${sug.important.map(s => `<li>${s.content}</li>`).join('')}</ul></div>` : ''}
  ${sug.optimization?.length ? `<div class="suggestion-box"><div class="priority">🟢 P2-优化建议（预计+10分）</div><ul>${sug.optimization.map(s => `<li>${s.content}</li>`).join('')}</ul></div>` : ''}

  <h2>四、岗位匹配分析</h2>
  <table class="match-table">
    <tr><th>目标职位</th><td>${match.targetPosition || '未指定'}</td></tr>
    <tr><th>匹配技能</th><td class="matched">${(match.matchedSkills || []).join(', ') || '无'}</td></tr>
    <tr><th>缺失技能</th><td class="missing">${(match.missingSkills || []).join(', ') || '无'}</td></tr>
    <tr><th>匹配度</th><td><strong>${match.matchScore || '-'}</strong></td></tr>
  </table>

  <h2>五、总体评价</h2>
  <div class="summary-box"><p>${data.summary || '暂无总体评价'}</p></div>

  <div class="footer"><p>📋 简历诊断报告 | 由AI生成</p></div>
</div>
</body>
</html>`;
  }

  // 生成PDF
  async generatePDF(html) {
    const browser = await chromium.launch({
      executablePath: '/usr/bin/google-chrome-stable',
      args: ['--no-sandbox', '--disable-dev-shm-usage']
    });
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);
    
    const pdfPath = '/tmp/resume_diagnosis.pdf';
    await page.pdf({ path: pdfPath, format: 'A4', printBackground: true, margin: { top: 0, bottom: 0, left: 0, right: 0 } });
    await browser.close();
    return pdfPath;
  }

  // 发送到飞书
  async sendToFeishu(pdfPath) {
    const response = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ app_id: CONFIG.APP_ID, app_secret: CONFIG.APP_SECRET })
    });
    const { tenant_access_token: token } = await response.json();
    
    const formData = new FormData();
    formData.append('file_type', 'stream');
    formData.append('file_name', '简历诊断报告.pdf');
    formData.append('file', new Blob([fs.readFileSync(pdfPath)]), 'diagnosis.pdf');
    
    const upload = await fetch('https://open.feishu.cn/open-apis/im/v1/files', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    });
    const { file_key } = await upload.json();
    
    await fetch('https://open.feishu.cn/open-apis/im/v1/messages?receive_id_type=open_id', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ receive_id: CONFIG.USER_OPEN_ID, msg_type: 'file', content: JSON.stringify({ file_key }) })
    });
  }

  // 执行诊断
  async run(text) {
    console.log("🔍 开始简历诊断...");
    const result = await this.diagnose(text);
    if (!result) throw new Error('诊断失败');
    
    console.log("📄 生成诊断报告PDF...");
    const html = this.generateReport(result);
    const pdf = await this.generatePDF(html);
    
    console.log("📤 发送诊断报告...");
    await this.sendToFeishu(pdf);
    
    return result;
  }
}

module.exports = { ResumeDiagnoser };
