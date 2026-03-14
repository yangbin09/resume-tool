/**
 * 诊断策略 - 策略模式具体实现
 */

const { Strategy } = require('./Strategy');
const { AIService } = require('../../services/AIService');

class DiagnoseStrategy extends Strategy {
  constructor(options = {}) {
    super(options);
    this.industry = options.industry || 'IT';
    this.aiService = new AIService();
  }

  /**
   * 执行简历诊断
   * @param {string} content - 简历内容
   * @param {Object} context - 上下文
   * @returns {Promise<Object>}
   */
  async execute(content, context = {}) {
    if (!this.validate(content)) {
      throw new Error('简历内容不足20字');
    }

    // 调用 AI 诊断
    const result = await this.aiService.diagnose(content, {
      industry: this.industry,
      ...context
    });

    return {
      success: true,
      type: 'diagnose',
      data: result,
      industry: this.industry,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * 设置行业
   * @param {string} industry
   */
  setIndustry(industry) {
    this.industry = industry;
  }
}

module.exports = { DiagnoseStrategy };
