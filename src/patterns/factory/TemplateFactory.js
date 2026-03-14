/**
 * 模板工厂 - 工厂模式
 * 创建和管理简历模板
 */

class TemplateFactory {
  constructor() {
    this.templates = null;
    this.loadTemplates();
  }

  // 加载模板
  loadTemplates() {
    try {
      this.templates = require('../../../utils/templates');
    } catch (e) {
      this.templates = this.getDefaultTemplates();
    }
  }

  // 获取默认模板
  getDefaultTemplates() {
    return {
      1: { id: 1, name: '经典商务', category: 'classic', colors: { primary: '#1a365d', secondary: '#2c5282', text: '#333', bg: '#f7fafc' }, header: 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)', border: '2px solid #1a365d' },
      2: { id: 2, name: '简约现代', category: 'modern', colors: { primary: '#333', secondary: '#666', text: '#333', bg: '#fafafa' }, header: '#fff', border: '1px solid #ddd' },
      3: { id: 3, name: '科技蓝', category: 'tech', colors: { primary: '#0066cc', secondary: '#0088ff', text: '#333', bg: '#f0f7ff' }, header: 'linear-gradient(135deg, #004488 0%, #0066cc 100%)', border: '2px solid #0066cc' },
      4: { id: 4, name: '稳重灰', category: 'professional', colors: { primary: '#4a5568', secondary: '#718096', text: '#333', bg: '#f7f7f7' }, header: 'linear-gradient(135deg, #2d3748 0%, #4a5568 100%)', border: '2px solid #4a5568' },
      5: { id: 5, name: '活力橙', category: 'creative', colors: { primary: '#ed8936', secondary: '#f6ad55', text: '#333', bg: '#fffaf0' }, header: 'linear-gradient(135deg, #dd6b20 0%, #ed8936 100%)', border: '2px solid #ed8936' },
      6: { id: 6, name: '清新绿', category: 'creative', colors: { primary: '#38a169', secondary: '#48bb78', text: '#333', bg: '#f0fff4' }, header: 'linear-gradient(135deg, #276749 0%, #38a169 100%)', border: '2px solid #38a169' },
      7: { id: 7, name: '豪华金', category: 'premium', colors: { primary: '#b7791f', secondary: '#d69e2e', text: '#333', bg: '#fffff0' }, header: 'linear-gradient(135deg, #744210 0%, #b7791f 100%)', border: '2px solid #b7791f' },
      8: { id: 8, name: '极简黑白', category: 'minimal', colors: { primary: '#000', secondary: '#333', text: '#000', bg: '#fff' }, header: '#000', border: '1px solid #000' }
    };
  }

  /**
   * 获取所有模板
   * @returns {Array}
   */
  getAll() {
    return Object.values(this.templates);
  }

  /**
   * 根据 ID 获取模板
   * @param {number} id
   * @returns {Object}
   */
  getById(id) {
    return this.templates[id] || this.templates[1];
  }

  /**
   * 根据类别获取模板
   * @param {string} category
   * @returns {Array}
   */
  getByCategory(category) {
    return this.getAll().filter(t => t.category === category);
  }

  /**
   * 获取模板列表（简化信息）
   * @returns {Array}
   */
  getList() {
    return this.getAll().map(t => ({
      id: t.id,
      name: t.name,
      category: t.category
    }));
  }

  /**
   * 验证模板 ID
   * @param {number} id
   * @returns {boolean}
   */
  validate(id) {
    return !!this.templates[id];
  }
}

module.exports = { TemplateFactory };
