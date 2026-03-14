/**
 * AI 服务 - 封装 AI API 调用
 */

const { ConfigManager } = require('../patterns/singleton/ConfigManager');

class AIService {
  constructor() {
    this.config = new ConfigManager();
    // Ensure we get latest config
    this.aiConfig = this.config.get('ai') || {}; 
  }

  get configData() {
    return this.config.get('ai') || {};
  }

  /**
   * 调用 AI 优化简历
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

注意：不要出现"AI"、"优化"等字样。只返回JSON。

简历内容：
${content}`;

    return await this.callAI(prompt, true);
  }

  /**
   * 调用 AI 诊断简历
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

    return await this.callAI(prompt, true);
  }

  /**
   * Magic Write - 局部润色
   */
  async magicWrite(content, action, industry = 'IT') {
    let instruction = '';
    switch(action) {
      case 'expand': instruction = '扩写这段内容，使其更丰富、具体，增加细节描述。'; break;
      case 'shorten': instruction = '精简这段内容，保留核心信息，去除冗余，使其更干练。'; break;
      case 'polish': instruction = '润色这段内容，使其表达更专业、更符合职场规范。'; break;
      case 'translate': instruction = '将这段内容翻译为英文，注意使用专业术语。'; break;
      default: instruction = '优化这段内容。';
    }

    const prompt = `请对以下简历片段进行【${instruction}】操作。
    
    行业背景：${industry}
    
    原始内容：
    ${content}
    
    输出要求：直接输出优化后的内容，不要包含任何解释、前缀或后缀。不要使用Markdown代码块。`;
    
    return await this.callAI(prompt, false);
  }

  /**
   * JD 匹配分析
   */
  async jdMatch(resumeData, jd) {
    // 简化 resumeData 以节省 token
    const simpleResume = {
      summary: resumeData.summary,
      work: resumeData.work.map(w => `${w.company} ${w.position}: ${w.highlights.join('; ')}`),
      projects: resumeData.projects.map(p => `${p.name}: ${p.description}`),
      skills: resumeData.skills
    };
    const resumeContent = JSON.stringify(simpleResume);
    
    const prompt = `请对比以下简历和职位描述(JD)，进行匹配度分析。

    ## 职位描述 (JD)
    ${jd}

    ## 候选人简历
    ${resumeContent}

    ## 分析要求
    1. 计算匹配度评分 (0-100)
    2. 列出匹配的技能/经验点 (3-5个)
    3. 列出缺失的关键技能/经验点 (3-5个)
    4. 给出针对该职位的修改建议 (100字以内)

    ## 输出格式 (JSON)
    {
      "score": 85,
      "matched": ["匹配点1", "匹配点2"],
      "missing": ["缺失点1", "缺失点2"],
      "suggestion": "整体修改建议..."
    }
    `;

    return await this.callAI(prompt, true);
  }

  /**
   * 调用 AI API
   * @param {string} prompt
   * @param {boolean} expectJson
   * @returns {Promise<Object|string>}
   */
  async callAI(prompt, expectJson = true) {
    const { apiKey, baseUrl, model } = this.configData;
    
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
          model: model || 'deepseek-chat',
          messages: [
            { role: 'system', content: '你是一个专业的简历优化师和诊断师。' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          stream: false
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`API Error: ${response.status} ${errText}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '';
      
      if (expectJson) {
        // 尝试提取 JSON
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            return JSON.parse(jsonMatch[0]);
          } catch (e) {
            console.error('JSON Parse Error:', e);
            // Fallback: return raw content if parse fails? Or null?
            // Let's return null to indicate failure
            return null;
          }
        }
        return null;
      }
      
      return content.trim();
    } catch (e) {
      console.error('AI 调用失败:', e.message);
      throw new Error(`AI 调用失败: ${e.message}`);
    }
  }
}

module.exports = { AIService };
