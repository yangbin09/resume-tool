/**
 * 文件服务 - 文件处理
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { ConfigManager } = require('../patterns/singleton/ConfigManager');

class FileService {
  constructor() {
    this.config = new ConfigManager();
    this.fileConfig = this.config.get('file');
    this.ensureDirs();
  }

  // 确保目录存在
  ensureDirs() {
    const dirs = [this.fileConfig.uploadDir, this.fileConfig.outputDir];
    dirs.forEach(dir => {
      const fullPath = path.join(__dirname, '../../', dir);
      if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
      }
    });
  }

  /**
   * 提取文件内容
   * @param {string} filePath - 文件路径
   * @returns {string|null}
   */
  extractContent(filePath) {
    if (!filePath || !fs.existsSync(filePath)) return null;
    
    const ext = path.extname(filePath).toLowerCase();
    
    if (ext === '.txt' || ext === '.md') {
      return fs.readFileSync(filePath, 'utf8');
    }
    
    if (ext === '.pdf') {
      return this.extractPDF(filePath);
    }
    
    if (ext === '.docx') {
      return this.extractDOCX(filePath);
    }
    
    return null;
  }

  /**
   * 提取 PDF 内容
   * @param {string} filePath
   * @returns {string}
   */
  extractPDF(filePath) {
    try {
      const extractor = this.fileConfig.pdfExtractor;
      if (!extractor) {
        console.warn('PDF 提取器未配置');
        return null;
      }
      return execSync(`python3 "${extractor}" "${filePath}" 2>/dev/null`, {
        encoding: 'utf8',
        maxBuffer: 10 * 1024 * 1024
      }).trim();
    } catch (e) {
      console.error('PDF 提取失败:', e.message);
      return null;
    }
  }

  /**
   * 提取 DOCX 内容
   * @param {string} filePath
   * @returns {string}
   */
  extractDOCX(filePath) {
    try {
      const script = `import docx;doc=docx.Document("${filePath.replace(/\\/g, '\\\\')}");""".join([p.text for p in doc.paragraphs])`;
      return execSync(`python3 -c "${script}"`, { encoding: 'utf8' }).trim();
    } catch (e) {
      console.error('DOCX 提取失败:', e.message);
      return null;
    }
  }

  /**
   * 保存上传的文件
   * @param {Buffer} buffer - 文件内容
   * @param {string} filename - 文件名
   * @returns {string} 保存的路径
   */
  saveUpload(buffer, filename) {
    const uploadDir = path.join(__dirname, '../../', this.fileConfig.uploadDir);
    const timestamp = Date.now();
    const savedName = `${timestamp}_${filename}`;
    const savedPath = path.join(uploadDir, savedName);
    fs.writeFileSync(savedPath, buffer);
    return savedPath;
  }

  /**
   * 生成 Markdown 文件
   * @param {Object} data - 简历数据
   * @returns {string} 文件路径
   */
  generateMarkdown(data) {
    let content = `# ${data.basic.name || '简历'}\n\n`;
    content += `**${data.basic.title || ''}** | ${data.basic.phone || ''} | ${data.basic.email || ''}\n\n`;
    content += `${data.basic.location || ''}\n\n`;

    if (data.summary) {
      content += `## 个人优势\n${data.summary}\n\n`;
    }

    if (data.education && data.education.length) {
      content += `## 教育经历\n`;
      data.education.forEach(edu => {
        content += `### ${edu.school}\n`;
        content += `- ${edu.degree} | ${edu.period}\n`;
        if (edu.description) content += `- ${edu.description}\n`;
        content += `\n`;
      });
    }

    if (data.work && data.work.length) {
      content += `## 工作经历\n`;
      data.work.forEach(work => {
        content += `### ${work.company} - ${work.position}\n`;
        content += `*${work.period}*\n\n`;
        if (work.highlights && work.highlights.length) {
          work.highlights.forEach(h => {
            content += `- ${h}\n`;
          });
        }
        content += `\n`;
      });
    }

    if (data.projects && data.projects.length) {
      content += `## 项目经验\n`;
      data.projects.forEach(proj => {
        content += `### ${proj.name}\n`;
        content += `*${proj.role} | ${proj.period}*\n\n`;
        content += `${proj.description}\n\n`;
      });
    }

    if (data.skills) {
      content += `## 技能\n`;
      if (data.skills.professional && data.skills.professional.length) {
        content += `**专业技能**: ${data.skills.professional.join(', ')}\n\n`;
      }
      if (data.skills.tools && data.skills.tools.length) {
        content += `**工具/框架**: ${data.skills.tools.join(', ')}\n\n`;
      }
    }

    const filename = `resume_${Date.now()}.md`;
    const outputPath = path.join(__dirname, '../../', this.fileConfig.outputDir, filename);
    fs.writeFileSync(outputPath, content);
    return outputPath;
  }

  /**
   * 生成 DOCX 文件
   * @param {Object} data - 简历数据
   * @returns {Promise<string>} 文件路径
   */
  async generateDocx(data) {
    const docx = require('docx');
    const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } = docx;

    const children = [];

    // Header
    children.push(new Paragraph({
      text: data.basic.name || '简历',
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER
    }));

    children.push(new Paragraph({
      children: [
        new TextRun({ text: `${data.basic.title || ''} | ${data.basic.phone || ''} | ${data.basic.email || ''}` }),
      ],
      alignment: AlignmentType.CENTER
    }));
    
    if (data.basic.location) {
      children.push(new Paragraph({
        text: data.basic.location,
        alignment: AlignmentType.CENTER
      }));
    }
    
    children.push(new Paragraph({ text: "" })); // Empty line

    // Summary
    if (data.summary) {
      children.push(new Paragraph({ text: "个人优势", heading: HeadingLevel.HEADING_2 }));
      children.push(new Paragraph({ text: data.summary }));
      children.push(new Paragraph({ text: "" }));
    }

    // Work
    if (data.work && data.work.length) {
      children.push(new Paragraph({ text: "工作经历", heading: HeadingLevel.HEADING_2 }));
      data.work.forEach(work => {
        children.push(new Paragraph({
          children: [
            new TextRun({ text: work.company, bold: true }),
            new TextRun({ text: ` - ${work.position}` }),
            new TextRun({ text: ` (${work.period})`, italics: true })
          ]
        }));
        if (work.highlights) {
          work.highlights.forEach(h => {
             children.push(new Paragraph({ text: h, bullet: { level: 0 } }));
          });
        }
        children.push(new Paragraph({ text: "" }));
      });
    }
    
    // Education
    if (data.education && data.education.length) {
      children.push(new Paragraph({ text: "教育经历", heading: HeadingLevel.HEADING_2 }));
      data.education.forEach(edu => {
        children.push(new Paragraph({
          children: [
            new TextRun({ text: edu.school, bold: true }),
            new TextRun({ text: ` - ${edu.degree}` }),
            new TextRun({ text: ` (${edu.period})`, italics: true })
          ]
        }));
        if (edu.description) {
           children.push(new Paragraph({ text: edu.description }));
        }
        children.push(new Paragraph({ text: "" }));
      });
    }

    // Projects
    if (data.projects && data.projects.length) {
      children.push(new Paragraph({ text: "项目经验", heading: HeadingLevel.HEADING_2 }));
      data.projects.forEach(proj => {
        children.push(new Paragraph({
          children: [
            new TextRun({ text: proj.name, bold: true }),
            new TextRun({ text: ` - ${proj.role}` }),
            new TextRun({ text: ` (${proj.period})`, italics: true })
          ]
        }));
        if (proj.description) {
           children.push(new Paragraph({ text: proj.description }));
        }
        children.push(new Paragraph({ text: "" }));
      });
    }

    // Skills
    if (data.skills && (data.skills.professional?.length || data.skills.tools?.length)) {
      children.push(new Paragraph({ text: "技能", heading: HeadingLevel.HEADING_2 }));
      if (data.skills.professional && data.skills.professional.length) {
        children.push(new Paragraph({
          children: [
            new TextRun({ text: "专业技能: ", bold: true }),
            new TextRun({ text: data.skills.professional.join(', ') })
          ]
        }));
      }
      if (data.skills.tools && data.skills.tools.length) {
        children.push(new Paragraph({
          children: [
            new TextRun({ text: "工具/框架: ", bold: true }),
            new TextRun({ text: data.skills.tools.join(', ') })
          ]
        }));
      }
    }

    const doc = new Document({
      sections: [{
        properties: {},
        children: children
      }]
    });

    const buffer = await Packer.toBuffer(doc);
    const filename = `resume_${Date.now()}.docx`;
    const outputPath = path.join(__dirname, '../../', this.fileConfig.outputDir, filename);
    fs.writeFileSync(outputPath, buffer);
    return outputPath;
  }
}

module.exports = { FileService };
