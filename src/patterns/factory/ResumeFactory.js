/**
 * 简历工厂 - 工厂模式
 * 创建简历实例
 */

const path = require('path');

class ResumeFactory {
  constructor() {
    this.templates = null;
    this.industries = null;
  }

  // 加载模板
  loadTemplates() {
    if (!this.templates) {
      this.templates = require('../../../utils/templates');
    }
    return this.templates;
  }

  // 加载行业
  loadIndustries() {
    if (!this.industries) {
      this.industries = require('../../../utils/industries');
    }
    return this.industries;
  }

  /**
   * 创建简历实例
   * @param {Object} data - 简历数据
   * @returns {Object} 简历实例
   */
  create(data = {}) {
    return {
      id: data.id || null,
      name: data.name || '',
      title: data.title || '',
      content: data.content || '',
      optimizedContent: data.optimizedContent || null,
      templateId: data.templateId || 1,
      industry: data.industry || 'IT',
      status: data.status || 'draft',
      createdAt: data.createdAt || new Date().toISOString(),
      updatedAt: data.updatedAt || new Date().toISOString(),
      // 方法
      getBasic: () => ({
        name: data.basic?.name || data.name || '',
        title: data.basic?.title || data.title || '',
        email: data.basic?.email || '',
        phone: data.basic?.phone || '',
        location: data.basic?.location || ''
      }),
      getSummary: () => data.summary || '',
      getEducation: () => data.education || [],
      getWork: () => data.work || [],
      getProjects: () => data.projects || [],
      getSkills: () => data.skills || { professional: [], tools: [] },
      toJSON: () => ({ ...data })
    };
  }

  /**
   * 从原始文本创建简历
   * @param {string} text - 原始文本
   * @param {Object} options - 选项
   * @returns {Object}
   */
  createFromText(text, options = {}) {
    return this.create({
      content: text,
      templateId: options.templateId || 1,
      industry: options.industry || 'IT',
      status: 'pending'
    });
  }

  /**
   * 从文件创建简历
   * @param {string} filePath - 文件路径
   * @param {Object} options - 选项
   * @returns {Object}
   */
  async createFromFile(filePath, options = {}) {
    const FileService = require('../../services/FileService');
    const fileService = new FileService();
    
    const content = await fileService.extractContent(filePath);
    if (!content) {
      throw new Error('无法读取文件内容');
    }
    
    return this.createFromText(content, options);
  }
}

module.exports = { ResumeFactory };
