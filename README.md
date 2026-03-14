# Resume Tool v2.0

简历优化与诊断工具 - 本地 Web 版

## 功能特性

- 📄 简历 AI 优化 - 生成精美 PDF
- 🔍 简历诊断 - 分析问题，给出诊断报告
- 🎨 8 种精美模板
- 📊 使用统计
- 💾 本地 SQLite 数据库存储

## 技术架构

- **前端**: Vue 3 + Element Plus
- **后端**: Node.js + Express
- **数据库**: SQLite
- **PDF**: Playwright
- **AI**: DeepSeek API

## 设计模式

| 模式 | 应用 |
|------|------|
| 单例模式 | ConfigManager 配置管理 |
| 工厂模式 | ResumeFactory, TemplateFactory |
| 策略模式 | OptimizeStrategy, DiagnoseStrategy |
| 观察者模式 | EventManager 事件系统 |

## 快速开始

```bash
# 安装依赖
npm install
cd web && npm install && cd ..

# 启动服务
npm run dev

# 访问
http://localhost:5173
```

## 目录结构

```
resume-tool/
├── config.json           # 配置文件
├── server.js             # Express 服务器
├── package.json
├── src/
│   ├── core/            # 核心业务
│   ├── patterns/        # 设计模式
│   │   ├── factory/     # 工厂模式
│   │   ├── strategy/    # 策略模式
│   │   ├── observer/   # 观察者模式
│   │   └── singleton/   # 单例模式
│   ├── services/        # 服务层
│   └── utils/           # 工具
└── web/                 # Vue 前端
    ├── src/
    │   ├── views/       # 页面组件
    │   └── components/  # 公共组件
    └── package.json
```

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/templates | 获取模板列表 |
| GET | /api/industries | 获取行业列表 |
| POST | /api/resume/optimize | 优化简历 |
| POST | /api/resume/diagnose | 诊断简历 |
| POST | /api/resume/:id/pdf | 生成 PDF |
| GET | /api/resumes | 获取历史记录 |
| GET | /api/stats | 获取统计数据 |
| POST | /api/upload | 上传文件 |

## 配置说明

编辑 `config.json`：

```json
{
  "ai": {
    "apiKey": "your-api-key",
    "model": "deepseek-chat"
  },
  "server": {
    "port": 3000
  }
}
```

## 许可证

MIT
