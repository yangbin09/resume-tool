/**
 * AI 服务 - 封装 AI API 调用
 */

const { ConfigManager } = require('../patterns/singleton/ConfigManager');

class AIService {
  constructor() {
    this.config = new ConfigManager();
    this.aiConfig = this.config.get('ai');
  }

  /**
   * 调用 AI 优化简历
   * @param {string} content - 原始简历内容
   * @param {Object} options - 选项
   * @returns {Promise<Object>}
   */
  async optimize(content, options = {}) {
    const templateId = options.templateId || 1;
    const industry = options.industry || 'IT';
    
    const templates = require('../../utils/templates');
    const industries = require('../../utils/industries');
    
    const template = templates[templateId] || templates[1];
    const industryConfig = industries[industry.toUpperCase()] || industries['IT'];
    
    const prompt = `${industryConfig.prompt}

请优化以下简历内容。

## 重要要求
1. 项目经验必须非常详细，每个项目至少300字
2. 包含：项目背景、技术栈、具体工作内容、成果（用数据量化）
3. 工作经历也要详细展开，用数据说话
4. 个人优势要突出核心竞争力

## 输出格式（JSON）
{
  "basic": {"name": "", "title": "", "email": "", "phone": "", "location": ""},
  "summary": "个人优势（2-3句）",
  "education": [{"school": "", "degree": "", "period": "", "description": ""}],
  "work": [{"company": "", "position": "", "period": "", "highlights": ["", ""]}],
  "projects": [{"name": "", "role": "", "period": "", "description": ""}],
  "skills": {"professional": [], "tools": []}
}

注意：不要出现"AI"、"优化"等字样。

简历内容：
${content}`;

    return await this.callAI(prompt);
  }

  /**
   * 调用 AI 诊断简历
   * @param {string} content - 简历内容
   * @param {Object} options - 选项
   * @returns {Promise<Object>}
   */
  async diagnose(content, options = {}) {
    const industry = options.industry || 'IT';
    const industries = require('../../utils/industries');
    const industryConfig = industries[industry.toUpperCase()] || industries['IT'];
    
    const prompt = `你是专业的简历诊断师。请分析以下简历的问题并给出诊断报告。

## 行业背景
${industryConfig.prompt}

## 诊断要求
1. 分析简历的整体结构是否完整
2. 评估内容质量（是否具体、是否有数据支撑）
3. 找出问题并给出改进建议
4. 给出总分（0-100）

## 输出格式（JSON）
{
  "score": 85,
  "strengths": ["优势1", "优势2"],
  "weaknesses": ["问题1", "问题2"],
  "suggestions": [
    {"area": "结构", "issue": "问题描述", "suggestion": "改进建议"},
    {"area": "内容", "issue": "问题描述", "suggestion": "改进建议"}
  ]
}

简历内容：
${content}`;

    return await this.callAI(prompt);
  }

  /**
   * 调用 AI API
   * @param {string} prompt
   * @returns {Promise<Object>}
   */
  async callAI(prompt) {
    const { apiKey, baseUrl, model } = this.aiConfig;
    
    if (!apiKey) {
      throw new Error('AI API Key 未配置');
    }

    try {
      const response = await fetch(`${baseUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: model,
          messages: [
            { role: 'system', content: '你是一个专业的简历优化师和诊断师。' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 8000
        })
      });

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '';
      
      // 提取 JSON
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return null;
    } catch (e) {
      console.error('AI 调用失败:', e.message);
      throw new Error(`AI 调用失败: ${e.message}`);
    }
  }
}

module.exports = { AIService };
