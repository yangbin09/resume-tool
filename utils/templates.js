/**
 * 模板配置 - 8种简历模板
 * 使用策略模式
 */

module.exports = {
  // 模板1: 经典商务 - 蓝黑配色，传统正式
  1: {
    id: 1,
    name: '经典商务',
    description: '蓝黑配色，传统正式',
    colors: { primary: '#1a365d', secondary: '#2c5282', bg: '#f8fafc', text: '#333' },
    header: 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)',
    border: '2px solid #1a365d'
  },
  
  // 模板2: 简约现代 - 白色背景，简洁大方
  2: {
    id: 2,
    name: '简约现代',
    description: '白色背景，简洁大方',
    colors: { primary: '#333', secondary: '#666', bg: '#fff', text: '#333' },
    header: '#fff',
    border: 'none'
  },
  
  // 模板3: 科技蓝 - 深蓝渐变，IT/互联网
  3: {
    id: 3,
    name: '科技蓝',
    description: '深蓝渐变，IT/互联网',
    colors: { primary: '#0066cc', secondary: '#0099ff', bg: '#f0f7ff', text: '#333' },
    header: 'linear-gradient(135deg, #001a33 0%, #0066cc 100%)',
    border: '3px solid #0066cc'
  },
  
  // 模板4: 稳重灰 - 灰色系，金融/咨询
  4: {
    id: 4,
    name: '稳重灰',
    description: '灰色系，金融/咨询',
    colors: { primary: '#4a5568', secondary: '#718096', bg: '#f7fafc', text: '#333' },
    header: 'linear-gradient(135deg, #2d3748 0%, #4a5568 100%)',
    border: '2px solid #4a5568'
  },
  
  // 模板5: 活力橙 - 橙色点缀，年轻有活力
  5: {
    id: 5,
    name: '活力橙',
    description: '橙色点缀，年轻有活力',
    colors: { primary: '#ed8936', secondary: '#f6ad55', bg: '#fffaf0', text: '#333' },
    header: 'linear-gradient(135deg, #c05621 0%, #ed8936 100%)',
    border: '3px solid #ed8936'
  },
  
  // 模板6: 清新绿 - 绿色系，医疗/教育
  6: {
    id: 6,
    name: '清新绿',
    description: '绿色系，医疗/教育',
    colors: { primary: '#2f855a', secondary: '#48bb78', bg: '#f0fff4', text: '#333' },
    header: 'linear-gradient(135deg, #22543d 0%, #2f855a 100%)',
    border: '2px solid #2f855a'
  },
  
  // 模板7: 豪华金 - 金色边框，高端大气
  7: {
    id: 7,
    name: '豪华金',
    description: '金色边框，高端大气',
    colors: { primary: '#b7791f', secondary: '#d69e2e', bg: '#fffff0', text: '#333' },
    header: 'linear-gradient(135deg, #744210 0%, #b7791f 100%)',
    border: '4px solid #d69e2e'
  },
  
  // 模板8: 极简黑白 - 黑白配色，极简主义
  8: {
    id: 8,
    name: '极简黑白',
    description: '黑白配色，极简主义',
    colors: { primary: '#000', secondary: '#666', bg: '#fff', text: '#000' },
    header: '#000',
    border: '2px solid #000'
  }
};
