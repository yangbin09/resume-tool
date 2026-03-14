/**
 * 事件管理器 - 观察者模式
 * 实现事件订阅和发布
 */

class EventManager {
  constructor() {
    if (EventManager.instance) {
      return EventManager.instance;
    }
    this.events = new Map();
    EventManager.instance = this;
  }

  /**
   * 订阅事件
   * @param {string} event - 事件名称
   * @param {Function} callback - 回调函数
   * @returns {Function} 取消订阅的函数
   */
  on(event, callback) {
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }
    this.events.get(event).push(callback);

    // 返回取消订阅的函数
    return () => this.off(event, callback);
  }

  /**
   * 取消订阅
   * @param {string} event
   * @param {Function} callback
   */
  off(event, callback) {
    if (!this.events.has(event)) return;
    const callbacks = this.events.get(event);
    const index = callbacks.indexOf(callback);
    if (index > -1) {
      callbacks.splice(index, 1);
    }
  }

  /**
   * 发布事件
   * @param {string} event - 事件名称
   * @param {*} data - 事件数据
   */
  emit(event, data) {
    if (!this.events.has(event)) return;
    const callbacks = this.events.get(event);
    callbacks.forEach(callback => {
      try {
        callback(data);
      } catch (e) {
        console.error(`Event ${event} error:`, e.message);
      }
    });
  }

  /**
   * 只订阅一次
   * @param {string} event
   * @param {Function} callback
   */
  once(event, callback) {
    const wrapper = (data) => {
      callback(data);
      this.off(event, wrapper);
    };
    this.on(event, wrapper);
  }

  /**
   * 清除所有监听器
   * @param {string} event - 可选，指定事件名称
   */
  clear(event) {
    if (event) {
      this.events.delete(event);
    } else {
      this.events.clear();
    }
  }
}

// 预定义事件
const EVENTS = {
  RESUME_OPTIMIZE_START: 'resume:optimize:start',
  RESUME_OPTIMIZE_COMPLETE: 'resume:optimize:complete',
  RESUME_OPTIMIZE_ERROR: 'resume:optimize:error',
  RESUME_DIAGNOSE_START: 'resume:diagnose:start',
  RESUME_DIAGNOSE_COMPLETE: 'resume:diagnose:complete',
  RESUME_DIAGNOSE_ERROR: 'resume:diagnose:error',
  PDF_GENERATE_START: 'pdf:generate:start',
  PDF_GENERATE_COMPLETE: 'pdf:generate:complete',
  PDF_GENERATE_ERROR: 'pdf:generate:error',
  STATS_UPDATE: 'stats:update'
};

module.exports = { EventManager, EVENTS };
