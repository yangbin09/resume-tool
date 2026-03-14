/**
 * 策略上下文 - 策略模式管理器
 * 负责管理策略的切换和执行
 */

const { OptimizeStrategy } = require('./OptimizeStrategy');
const { DiagnoseStrategy } = require('./DiagnoseStrategy');

class StrategyContext {
  constructor() {
    this.strategy = null;
    this.strategies = {
      optimize: OptimizeStrategy,
      diagnose: DiagnoseStrategy
    };
  }

  /**
   * 设置策略
   * @param {string} type - 策略类型: 'optimize' | 'diagnose'
   * @param {Object} options - 策略选项
   */
  setStrategy(type, options = {}) {
    const StrategyClass = this.strategies[type];
    if (!StrategyClass) {
      throw new Error(`Unknown strategy type: ${type}`);
    }
    this.strategy = new StrategyClass(options);
    return this;
  }

  /**
   * 执行当前策略
   * @param {string} content - 输入内容
   * @param {Object} context - 上下文
   * @returns {Promise<Object>}
   */
  async execute(content, context = {}) {
    if (!this.strategy) {
      throw new Error('No strategy set. Please call setStrategy() first.');
    }
    return await this.strategy.execute(content, context);
  }

  /**
   * 快速优化（便捷方法）
   * @param {string} content
   * @param {Object} options
   */
  static async quickOptimize(content, options = {}) {
    const context = new StrategyContext();
    context.setStrategy('optimize', options);
    return await context.execute(content, options);
  }

  /**
   * 快速诊断（便捷方法）
   * @param {string} content
   * @param {Object} options
   */
  static async quickDiagnose(content, options = {}) {
    const context = new StrategyContext();
    context.setStrategy('diagnose', options);
    return await context.execute(content, options);
  }
}

module.exports = { StrategyContext };
