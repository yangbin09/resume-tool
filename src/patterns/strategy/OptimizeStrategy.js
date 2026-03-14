/**
 * 优化策略 - 策略模式具体实现
 */

const { Strategy } = require('./Strategy');
const { AIService } = require('../../services/AIService');

class OptimizeStrategy extends Strategy {
  constructor(options = {}) {
    super(options);
    this.templateId = options.templateId || 1;
    this.industry = options.industry || 'IT';
    this.aiService = new AIService();
  }

  /**
   * 执行简历优化
   * @param {string} content - 原始简历内容
   * @param {Object} context - 上下文
   * @returns {Promise<Object>}
   */
  async execute(content, context = {}) {
    if (!this.validate(content)) {
      throw new Error('简历内容不足20字');
    }

    // 调用 AI 优化
    const result = await this.aiService.optimize(content, {
      templateId: this.templateId,
      industry: this.industry,
      ...context
    });

    return {
      success: true,
      type: 'optimize',
      data: result,
      templateId: this.templateId,
      industry: this.industry,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * 设置模板
   * @param {number} templateId
   */
  setTemplate(templateId) {
    this.templateId = templateId;
  }

  /**
   * 设置行业
   * @param {string} industry
   */
  setIndustry(industry) {
    this.industry = industry;
  }
}

module.exports = { OptimizeStrategy };
