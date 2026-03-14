/**
 * 数据库服务 - SQLite 封装
 */

const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const { ConfigManager } = require('../patterns/singleton/ConfigManager');

class DatabaseService {
  constructor() {
    if (DatabaseService.instance) {
      return DatabaseService.instance;
    }
    
    this.config = new ConfigManager();
    const dbPath = path.join(__dirname, '../../', this.config.get('database.filename'));
    
    this.db = new sqlite3.Database(dbPath);
    this.init();
    DatabaseService.instance = this;
  }

  // 初始化数据库
  init() {
    this.db.serialize(() => {
      // 简历表
      this.db.run(`
        CREATE TABLE IF NOT EXISTS resumes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT,
          title TEXT,
          content TEXT,
          optimized_content TEXT,
          template_id INTEGER DEFAULT 1,
          industry TEXT DEFAULT 'IT',
          status TEXT DEFAULT 'draft',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // 诊断报告表
      this.db.run(`
        CREATE TABLE IF NOT EXISTS diagnoses (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          resume_id INTEGER,
          content TEXT,
          score INTEGER,
          suggestions TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (resume_id) REFERENCES resumes(id)
        )
      `);

      // 模板表
      this.db.run(`
        CREATE TABLE IF NOT EXISTS templates (
          id INTEGER PRIMARY KEY,
          name TEXT,
          category TEXT,
          config TEXT,
          is_active INTEGER DEFAULT 1
        )
      `);

      // 统计表
      this.db.run(`
        CREATE TABLE IF NOT EXISTS statistics (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          action TEXT,
          resume_id INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);
    });
  }

  // 通用查询
  query(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  // 通用执行
  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve({ lastID: this.lastID, changes: this.changes });
      });
    });
  }

  // ===== 简历操作 =====

  // 创建简历
  async createResume(data) {
    const sql = `
      INSERT INTO resumes (name, title, content, optimized_content, template_id, industry, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const result = await this.run(sql, [
      data.name || '',
      data.title || '',
      data.content || '',
      data.optimizedContent || '',
      data.templateId || 1,
      data.industry || 'IT',
      data.status || 'draft'
    ]);
    return result.lastID;
  }

  // 获取简历
  async getResume(id) {
    const rows = await this.query('SELECT * FROM resumes WHERE id = ?', [id]);
    return rows[0] || null;
  }

  // 获取所有简历
  async getAllResumes(limit = 50, offset = 0) {
    return await this.query(
      'SELECT * FROM resumes ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [limit, offset]
    );
  }

  // 更新简历
  async updateResume(id, data) {
    const fields = [];
    const values = [];
    
    if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
    if (data.title !== undefined) { fields.push('title = ?'); values.push(data.title); }
    if (data.content !== undefined) { fields.push('content = ?'); values.push(data.content); }
    if (data.optimizedContent !== undefined) { fields.push('optimized_content = ?'); values.push(data.optimizedContent); }
    if (data.templateId !== undefined) { fields.push('template_id = ?'); values.push(data.templateId); }
    if (data.industry !== undefined) { fields.push('industry = ?'); values.push(data.industry); }
    if (data.status !== undefined) { fields.push('status = ?'); values.push(data.status); }
    
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    
    const sql = `UPDATE resumes SET ${fields.join(', ')} WHERE id = ?`;
    return await this.run(sql, values);
  }

  // 删除简历
  async deleteResume(id) {
    await this.run('DELETE FROM diagnoses WHERE resume_id = ?', [id]);
    return await this.run('DELETE FROM resumes WHERE id = ?', [id]);
  }

  // ===== 诊断操作 =====

  // 添加诊断
  async addDiagnosis(data) {
    const sql = `
      INSERT INTO diagnoses (resume_id, content, score, suggestions)
      VALUES (?, ?, ?, ?)
    `;
    const result = await this.run(sql, [
      data.resumeId,
      data.content || '',
      data.score || 0,
      JSON.stringify(data.suggestions || [])
    ]);
    return result.lastID;
  }

  // 获取简历的诊断
  async getDiagnoses(resumeId) {
    return await this.query(
      'SELECT * FROM diagnoses WHERE resume_id = ? ORDER BY created_at DESC',
      [resumeId]
    );
  }

  // ===== 统计操作 =====

  // 记录操作
  async recordAction(action, resumeId = null) {
    const sql = 'INSERT INTO statistics (action, resume_id) VALUES (?, ?)';
    return await this.run(sql, [action, resumeId]);
  }

  // 获取统计
  async getStats() {
    const total = await this.query('SELECT COUNT(*) as count FROM resumes');
    const optimize = await this.query("SELECT COUNT(*) as count FROM statistics WHERE action = 'optimize'");
    const diagnose = await this.query("SELECT COUNT(*) as count FROM statistics WHERE action = 'diagnose'");
    const recent = await this.query(`
      SELECT DATE(created_at) as date, COUNT(*) as count 
      FROM resumes 
      WHERE created_at >= DATE('now', '-7 days')
      GROUP BY DATE(created_at)
      ORDER BY date
    `);
    
    return {
      total: total[0]?.count || 0,
      optimize: optimize[0]?.count || 0,
      diagnose: diagnose[0]?.count || 0,
      recent
    };
  }

  // 关闭数据库
  close() {
    this.db.close();
  }
}

module.exports = { DatabaseService };
