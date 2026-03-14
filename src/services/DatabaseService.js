const path = require('path');
const Database = require('better-sqlite3');
const { ConfigManager } = require('../patterns/singleton/ConfigManager');

class DatabaseService {
  constructor() {
    if (DatabaseService.instance) {
      return DatabaseService.instance;
    }
    
    this.config = new ConfigManager();
    const dbPath = path.join(__dirname, '../../', this.config.get('database.filename'));
    
    this.db = new Database(dbPath);
    this.init();
    DatabaseService.instance = this;
  }

  init() {
    this.db.exec(`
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

    this.db.exec(`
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

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS templates (
        id INTEGER PRIMARY KEY,
        name TEXT,
        category TEXT,
        config TEXT,
        is_active INTEGER DEFAULT 1
      )
    `);

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS statistics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action TEXT,
        resume_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
  }

  query(sql, params = []) {
    const stmt = this.db.prepare(sql);
    return stmt.all(...params);
  }

  run(sql, params = []) {
    const stmt = this.db.prepare(sql);
    const result = stmt.run(...params);
    return { lastID: result.lastInsertRowid, changes: result.changes };
  }

  async createResume(data) {
    const sql = `
      INSERT INTO resumes (name, title, content, optimized_content, template_id, industry, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const result = this.run(sql, [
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

  async getResume(id) {
    const rows = this.query('SELECT * FROM resumes WHERE id = ?', [id]);
    return rows[0] || null;
  }

  async getAllResumes(limit = 50, offset = 0) {
    return this.query(
      'SELECT * FROM resumes ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [limit, offset]
    );
  }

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
    return this.run(sql, values);
  }

  async deleteResume(id) {
    this.run('DELETE FROM diagnoses WHERE resume_id = ?', [id]);
    return this.run('DELETE FROM resumes WHERE id = ?', [id]);
  }

  async addDiagnosis(data) {
    const sql = `
      INSERT INTO diagnoses (resume_id, content, score, suggestions)
      VALUES (?, ?, ?, ?)
    `;
    const result = this.run(sql, [
      data.resumeId,
      data.content || '',
      data.score || 0,
      JSON.stringify(data.suggestions || [])
    ]);
    return result.lastID;
  }

  async getDiagnoses(resumeId) {
    return this.query(
      'SELECT * FROM diagnoses WHERE resume_id = ? ORDER BY created_at DESC',
      [resumeId]
    );
  }

  async recordAction(action, resumeId = null) {
    const sql = 'INSERT INTO statistics (action, resume_id) VALUES (?, ?)';
    return this.run(sql, [action, resumeId]);
  }

  async getStats() {
    const total = this.query('SELECT COUNT(*) as count FROM resumes');
    const optimize = this.query("SELECT COUNT(*) as count FROM statistics WHERE action = 'optimize'");
    const diagnose = this.query("SELECT COUNT(*) as count FROM statistics WHERE action = 'diagnose'");
    const recent = this.query(`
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

  close() {
    this.db.close();
  }
}

module.exports = { DatabaseService };
