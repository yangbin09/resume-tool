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
   * 保存输出文件
   * @param {Buffer} buffer - 文件内容
   * @param {string} filename - 文件名
   * @returns {string} 保存的路径
   */
  saveOutput(buffer, filename) {
    const outputDir = path.join(__dirname, '../../', this.fileConfig.outputDir);
    const savedPath = path.join(outputDir, filename);
    
    fs.writeFileSync(savedPath, buffer);
    return savedPath;
  }

  /**
   * 读取文件
   * @param {string} filePath
   * @returns {Buffer}
   */
  read(filePath) {
    return fs.readFileSync(filePath);
  }

  /**
   * 删除文件
   * @param {string} filePath
   */
  delete(filePath) {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  /**
   * 获取文件类型
   * @param {string} filename
   * @returns {string}
   */
  getFileType(filename) {
    const ext = path.extname(filename).toLowerCase();
    const types = {
      '.txt': 'text',
      '.md': 'text',
      '.pdf': 'pdf',
      '.docx': 'docx'
    };
    return types[ext] || 'unknown';
  }
}

module.exports = { FileService };
