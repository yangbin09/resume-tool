/**
 * 策略模式 - 抽象基类
 */

class Strategy {
  constructor(options = {}) {
    this.options = options;
  }

  /**
   * 执行策略
   * @param {string} content - 输入内容
   * @param {Object} context - 上下文
   * @returns {Promise<Object>}
   */
  async execute(content, context) {
    throw new Error('Strategy.execute() must be implemented');
  }

  /**
   * 验证输入
   * @param {string} content
   * @returns {boolean}
   */
  validate(content) {
    return content && content.length >= 20;
  }
}

module.exports = { Strategy };
