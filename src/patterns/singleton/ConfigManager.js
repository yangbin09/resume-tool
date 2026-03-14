/**
 * 配置管理器 - 单例模式
 * 集中管理所有配置
 */

const fs = require('fs');
const path = require('path');

class ConfigManager {
  constructor() {
    if (ConfigManager.instance) {
      return ConfigManager.instance;
    }
    this.config = null;
    this.configPath = path.join(__dirname, '../../../config.json');
    this.load();
    ConfigManager.instance = this;
  }

  // 加载配置
  load() {
    try {
      const data = fs.readFileSync(this.configPath, 'utf8');
      this.config = JSON.parse(data);
    } catch (e) {
      console.error('加载配置文件失败:', e.message);
      this.config = this.getDefaultConfig();
    }
  }

  // 获取默认配置
  getDefaultConfig() {
    return {
      server: { port: 3000, host: 'localhost' },
      database: { type: 'sqlite', filename: 'database.sqlite' },
      ai: { provider: 'deepseek', apiKey: '', baseUrl: 'https://api.deepseek.com', model: 'deepseek-chat' },
      pdf: { executablePath: '/usr/bin/google-chrome-stable', format: 'A4', margin: { top: 0, bottom: 0, left: 0, right: 0 } },
      file: { pdfExtractor: '', uploadDir: './uploads', outputDir: './outputs' }
    };
  }

  // 获取配置
  get(key) {
    if (!key) return this.config;
    return key.split('.').reduce((obj, k) => obj?.[k], this.config);
  }

  // 设置配置
  set(key, value) {
    const keys = key.split('.');
    let obj = this.config;
    for (let i = 0; i < keys.length - 1; i++) {
      obj[keys[i]] = obj[keys[i]] || {};
      obj = obj[keys[i]];
    }
    obj[keys[keys.length - 1]] = value;
    this.save();
  }

  // 保存配置
  save() {
    try {
      fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2), 'utf8');
    } catch (e) {
      console.error('保存配置文件失败:', e.message);
    }
  }

  // 重载配置
  reload() {
    this.load();
  }
}

module.exports = { ConfigManager };
