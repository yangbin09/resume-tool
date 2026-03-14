/**
 * 存储工具 - 状态持久化和历史记录
 * 使用单例模式
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = '/home/xiaoyang/py-tests/tools/resume';
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

// 状态配置
const STATE_CONFIG = {
  TIMEOUT: 30 * 60 * 1000, // 30分钟超时
  MAX_HISTORY: 100 // 最多保存100条
};

/**
 * 状态管理器
 */
class StateManager {
  constructor() {
    this.states = new Map();
    this.load();
  }

  // 从文件加载
  load() {
    try {
      if (fs.existsSync(STATE_FILE)) {
        const data = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
        // 清理过期状态
        const now = Date.now();
        for (const [userId, state] of Object.entries(data)) {
          if (now - state.updatedAt > STATE_CONFIG.TIMEOUT) {
            delete data[userId];
          } else {
            this.states.set(userId, state);
          }
        }
      }
    } catch (e) {
      console.error('加载状态失败:', e.message);
    }
  }

  // 保存到文件
  save() {
    try {
      const data = Object.fromEntries(this.states);
      fs.writeFileSync(STATE_FILE, JSON.stringify(data, null, 2));
    } catch (e) {
      console.error('保存状态失败:', e.message);
    }
  }

  // 获取状态
  get(userId) {
    return this.states.get(userId) || null;
  }

  // 设置状态
  set(userId, state) {
    this.states.set(userId, {
      ...state,
      updatedAt: Date.now()
    });
    this.save();
  }

  // 清除状态
  clear(userId) {
    this.states.delete(userId);
    this.save();
  }

  // 检查是否等待选择
  isWaitingForChoice(userId) {
    const state = this.get(userId);
    return state && state.step === 'waiting_choice';
  }

  // 检查是否等待内容
  isWaitingForContent(userId) {
    const state = this.get(userId);
    return state && state.step === 'waiting_content';
  }

  // 检查是否等待确认预览
  isWaitingForConfirm(userId) {
    const state = this.get(userId);
    return state && state.step === 'waiting_confirm';
  }
}

/**
 * 历史记录管理器
 */
class HistoryManager {
  constructor() {
    this.records = [];
    this.load();
  }

  // 从文件加载
  load() {
    try {
      if (fs.existsSync(HISTORY_FILE)) {
        const data = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
        this.records = data.records || [];
      }
    } catch (e) {
      console.error('加载历史失败:', e.message);
      this.records = [];
    }
  }

  // 保存到文件
  save() {
    try {
      fs.writeFileSync(HISTORY_FILE, JSON.stringify({
        records: this.records.slice(-STATE_CONFIG.MAX_HISTORY)
      }, null, 2));
    } catch (e) {
      console.error('保存历史失败:', e.message);
    }
  }

  // 添加记录
  add(record) {
    this.records.push({
      id: generateId(),
      ...record,
      createdAt: Date.now()
    });
    this.save();
  }

  // 获取用户历史
  getByUser(userId, limit = 10) {
    return this.records
      .filter(r => r.userId === userId)
      .slice(-limit)
      .reverse();
  }

  // 获取单条记录
  get(id) {
    return this.records.find(r => r.id === id);
  }

  // 删除记录
  delete(id) {
    this.records = this.records.filter(r => r.id !== id);
    this.save();
  }

  // 统计
  getStats(userId) {
    const userRecords = this.records.filter(r => r.userId === userId);
    const optimizeCount = userRecords.filter(r => r.type === 'optimize').length;
    const diagnoseCount = userRecords.filter(r => r.type === 'diagnose').length;
    
    return {
      total: userRecords.length,
      optimize: optimizeCount,
      diagnose: diagnoseCount
    };
  }
}

// 生成唯一ID
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// 导出单例
module.exports = {
  stateManager: new StateManager(),
  historyManager: new HistoryManager()
};
