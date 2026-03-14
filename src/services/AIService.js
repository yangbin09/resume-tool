/**
 * AI 服务 - 封装 AI API 调用
 */

const { ConfigManager } = require('../patterns/singleton/ConfigManager');

const MAX_RESUME_CONTENT_LENGTH = 3000;
const MAX_RETRY_TIMES = 3;

class AIService {
  constructor() {
    this.config = new ConfigManager();
    // Ensure we get latest config
    this.aiConfig = this.config.get('ai') || {}; 
  }

  get configData() {
    return this.config.get('ai') || {};
  }

  truncateText(text, maxLength = MAX_RESUME_CONTENT_LENGTH) {
    const normalized = typeof text === 'string' ? text : String(text || '');
    if (normalized.length <= maxLength) {
      return { text: normalized, truncated: false, originalLength: normalized.length };
    }
    return {
      text: normalized.slice(0, maxLength),
      truncated: true,
      originalLength: normalized.length
    };
  }

  isRetryableRequestError(error) {
    const code = error?.code || '';
    const message = (error?.message || '').toLowerCase();
    const retryableCodes = ['ECONNRESET', 'ETIMEDOUT', 'ECONNABORTED', 'ERR_NETWORK'];
    const retryableKeywords = ['aborted', 'terminated', 'socket hang up', 'timeout', 'network error'];
    if (retryableCodes.includes(code)) return true;
    return retryableKeywords.some(keyword => message.includes(keyword));
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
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
    const { text: safeContent, truncated, originalLength } = this.truncateText(content);
    const truncationHint = truncated
      ? `\n补充说明：原始简历内容共 ${originalLength} 字符，输入过长已自动截断为前 ${safeContent.length} 字符。`
      : '';
    
    const prompt = `${industryConfig.prompt}

请优化以下简历内容。

## 重要要求
1. 项目经验写 80-120 字，突出背景、职责、成果
2. 工作经历每条不超过 2 条要点，每条 40-80 字
3. 优先保留可量化成果和关键词
4. 个人优势保持 2-3 句，避免空话
5. 总输出控制在 1200 字以内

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
${truncationHint}

简历内容：
${safeContent}`;

    return await this.callAI(prompt, true);
  }

  /**
   * 调用 AI 诊断简历
   */
  async diagnose(content, options = {}) {
    const industry = options.industry || 'IT';
    const industries = require('../../utils/industries');
    const industryConfig = industries[industry.toUpperCase()] || industries['IT'];
    const { text: safeContent, truncated, originalLength } = this.truncateText(content);
    const truncationHint = truncated
      ? `\n补充说明：原始简历内容共 ${originalLength} 字符，输入过长已自动截断为前 ${safeContent.length} 字符。`
      : '';
    
    const prompt = `你是专业的简历诊断师。请分析以下简历的问题并给出诊断报告。

## 行业背景
${industryConfig.prompt}

## 诊断要求
1. 分析简历的整体结构是否完整
2. 评估内容质量（是否具体、是否有数据支撑）
3. 找出问题并给出改进建议
4. 给出总分（0-100）
5. 总输出控制在 1000 字以内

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
${truncationHint}

简历内容：
${safeContent}`;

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
    const resolvedBaseUrl = (baseUrl || 'https://api.deepseek.com').replace(/\/+$/, '');
    
    if (!apiKey) {
      console.error('[AIService] Error: API Key 未配置');
      throw new Error('AI API Key 未配置');
    }

    console.log(`[AIService] 准备调用 AI，URL: ${resolvedBaseUrl}/v1/chat/completions`);
    console.log(`[AIService] 使用模型: ${model || 'deepseek-chat'}`);
    console.log(`[AIService] Prompt 长度: ${prompt.length} 字符`);

    for (let attempt = 0; attempt <= MAX_RETRY_TIMES; attempt++) {
      try {
        const payload = {
          model: model || 'deepseek-chat',
          messages: [
            { role: 'system', content: '你是一个专业的简历优化师和诊断师。' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: expectJson ? 900 : 600,
          stream: false
        };
        
        console.log(`[AIService] 发送请求...`);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(new Error('timeout')), 120000);
        const response = await fetch(`${resolvedBaseUrl}/v1/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify(payload),
          signal: controller.signal
        }).finally(() => clearTimeout(timeoutId));

        const responseText = await response.text();
        console.log(`[AIService] 收到响应, 状态码: ${response.status} ${response.statusText}`);

        if (!response.ok) {
          const requestError = new Error(`API Error ${response.status}`);
          requestError.response = { status: response.status, data: responseText };
          throw requestError;
        }

        let data = {};
        try {
          data = responseText ? JSON.parse(responseText) : {};
        } catch (parseError) {
          throw new Error(`AI 返回了非 JSON 响应: ${parseError.message}`);
        }
        console.log(`[AIService] 成功解析响应 JSON，获取 choices`);
        const content = data.choices?.[0]?.message?.content || '';
        
        if (expectJson) {
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            try {
              const parsed = JSON.parse(jsonMatch[0]);
              console.log(`[AIService] JSON 提取和解析成功`);
              return parsed;
            } catch (e) {
              console.error('[AIService] JSON Parse Error:', e);
              console.error('[AIService] 尝试解析的文本:', jsonMatch[0]);
              return null;
            }
          }
          console.warn(`[AIService] 未能在响应中找到 JSON 结构`);
          return null;
        }
        
        return content.trim();
      } catch (e) {
        const canRetry = attempt < MAX_RETRY_TIMES && !e.response && this.isRetryableRequestError(e);
        if (canRetry) {
          const retryWait = 1200 * (attempt + 1);
          console.warn(`[AIService] 请求异常(${e.message})，${retryWait}ms 后重试(${attempt + 1}/${MAX_RETRY_TIMES})`);
          await this.sleep(retryWait);
          continue;
        }

        console.error('[AIService] AI 调用捕获到异常:');
        if (e.response) {
          console.error('  - Status:', e.response.status);
          console.error('  - Data:', e.response.data);
          throw new Error(`AI 调用失败: API Error ${e.response.status}`);
        } else {
          console.error('  - Name:', e.name);
          console.error('  - Message:', e.message);
          console.error('  - Stack:', e.stack);
          throw new Error(`AI 调用失败: 网络请求失败 (${e.message})`);
        }
      }
    }
  }
}

module.exports = { AIService };
