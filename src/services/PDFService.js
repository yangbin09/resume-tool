/**
 * PDF 服务 - PDF 生成
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { ConfigManager } = require('../patterns/singleton/ConfigManager');
const { EventManager, EVENTS } = require('../patterns/observer/EventManager');

class PDFService {
  constructor() {
    this.config = new ConfigManager();
    this.pdfConfig = this.config.get('pdf');
    this.eventManager = new EventManager();
  }

  /**
   * 生成 HTML
   * @param {Object} data - 简历数据
   * @param {number} templateId - 模板 ID
   * @returns {string}
   */
  generateHTML(data, templateId = 1) {
    const templates = require('../../utils/templates');
    const template = templates[templateId] || templates[1];
    
    const safeGet = (obj, path, def = '') => 
      path.split('.').reduce((o, k) => (o && o[k] !== undefined) ? o[k] : def, obj);

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>简历 - ${safeGet(data, 'basic.name', '简历')}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: "PingFang SC", "Microsoft YaHei", sans-serif; font-size: 10pt; line-height: 1.7; color: ${template.colors.text}; }
    .page { width: 210mm; min-height: 297mm; padding: 18mm 20mm; margin: 0 auto; background: #fff; page-break-after: always; }
    .page:last-child { page-break-after: avoid; }
    .cover { display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100%; background: ${template.header}; color: #fff; text-align: center; }
    .cover .name { font-size: 44pt; font-weight: 700; margin-bottom: 15px; letter-spacing: 6px; }
    .cover .title { font-size: 20pt; margin-bottom: 40px; opacity: 0.95; }
    .cover .divider { width: 60px; height: 2px; background: rgba(255,255,255,0.6); margin: 25px 0; }
    .cover .info { font-size: 11pt; opacity: 0.85; line-height: 2.2; }
    h1 { font-size: 16pt; color: ${template.colors.primary}; border-bottom: ${template.border}; padding-bottom: 8px; margin: 25px 0 18px; }
    h2 { font-size: 12pt; color: ${template.colors.secondary}; margin: 18px 0 10px; }
    p { margin-bottom: 6px; }
    ul { margin-left: 18px; }
    li { margin-bottom: 4px; }
    .summary { background: ${template.colors.bg}; padding: 15px 18px; border-left: 4px solid ${template.colors.primary}; margin-bottom: 20px; line-height: 1.8; }
    .work-item { margin-bottom: 22px; padding: 14px; background: ${template.colors.bg}; border-left: 3px solid ${template.colors.primary}; }
    .work-header { display: flex; justify-content: space-between; margin-bottom: 10px; }
    .work-header .company { font-weight: 600; font-size: 11pt; }
    .work-header .period { color: #666; font-size: 9pt; }
    .work-position { color: ${template.colors.secondary}; margin-bottom: 8px; font-size: 10pt; }
    .work-highlights li { margin-bottom: 4px; font-size: 9.5pt; }
    .project-item { margin-bottom: 22px; padding: 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 4px; }
    .project-header { display: flex; justify-content: space-between; margin-bottom: 10px; }
    .project-header .name { font-weight: 600; font-size: 11pt; }
    .project-header .period { color: #666; font-size: 9pt; }
    .project-role { color: ${template.colors.secondary}; font-size: 9.5pt; margin-bottom: 8px; }
    .project-desc { font-size: 9.5pt; line-height: 1.8; color: #444; }
    .skills-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .skill-category { padding: 12px; background: ${template.colors.bg}; border-radius: 4px; }
    .skill-category h3 { color: ${template.colors.primary}; margin-bottom: 8px; font-size: 10pt; }
    .skill-tags { display: flex; flex-wrap: wrap; gap: 6px; }
    .skill-tag { padding: 3px 10px; background: #e2e8f0; border-radius: 3px; font-size: 8.5pt; }
    .edu-item { margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px solid #eee; }
    .edu-header { display: flex; justify-content: space-between; }
    .edu-header .school { font-weight: 600; }
    .edu-header .period { color: #666; font-size: 9pt; }
    .edu-degree { color: ${template.colors.secondary}; font-size: 10pt; }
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
  <div style="margin-top: 50px; text-align: center; color: #999; font-size: 9pt;"><p>—— ${template.name}模板 ——</p></div>
  <div class="page-number">4 / 4</div>
</div>
</body>
</html>`;
  }

  /**
   * 生成 PDF
   * @param {string} html - HTML 内容
   * @param {string} outputPath - 输出路径
   * @returns {Promise<string>}
   */
  async generatePDF(html, outputPath) {
    this.eventManager.emit(EVENTS.PDF_GENERATE_START, { outputPath });
    
    try {
      const browser = await chromium.launch({
        executablePath: this.pdfConfig.executablePath,
        args: ['--no-sandbox', '--disable-dev-shm-usage']
      });
      
      const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
      await page.setContent(html, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2000);
      
      await page.pdf({
        path: outputPath,
        format: this.pdfConfig.format || 'A4',
        printBackground: true,
        margin: this.pdfConfig.margin || { top: 0, bottom: 0, left: 0, right: 0 }
      });
      
      await browser.close();
      
      this.eventManager.emit(EVENTS.PDF_GENERATE_COMPLETE, { outputPath });
      return outputPath;
    } catch (e) {
      this.eventManager.emit(EVENTS.PDF_GENERATE_ERROR, { outputPath, error: e.message });
      throw e;
    }
  }

  /**
   * 生成预览图
   * @param {string} html - HTML 内容
   * @param {string} outputPath - 输出路径
   * @returns {Promise<string>}
   */
  async generatePreview(html, outputPath) {
    const browser = await chromium.launch({
      executablePath: this.pdfConfig.executablePath,
      args: ['--no-sandbox', '--disable-dev-shm-usage']
    });
    
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);
    
    await page.screenshot({ path: outputPath, fullPage: true });
    await browser.close();
    
    return outputPath;
  }
}

module.exports = { PDFService };
