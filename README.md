# 📄 简历工具 (Resume Tool)

简历优化与诊断工具，支持多轮对话、多种模板、PDF 生成。

## 功能

- 📄 **优化简历** - 生成精美 PDF（带预览确认）
- 🔍 **简历诊断** - 分析问题，给出诊断报告
- ⚡ **快速优化** - 直接生成 PDF（跳过预览）
- 📚 **历史记录** - 查看优化/诊断历史
- 📊 **统计数据** - 查看使用统计

## 模板 (8种)

1. 经典商务
2. 简约现代
3. 科技蓝
4. 稳重灰
5. 活力橙
6. 清新绿
7. 豪华金
8. 极简黑白

## 使用

```bash
cd resume-tool
node main.js
```

## 项目结构

```
├── main.js              # 主入口 CLI
├── state.json           # 状态管理
├── package.json         # 项目配置
├── core/
│   ├── resumeOptimizer.js   # 简历优化核心
│   └── resumeDiagnoser.js   # 简历诊断核心
├── data/                # 数据目录
└── utils/
    ├── industries.js    # 行业配置
    ├── storage.js       # 存储工具
    └── templates.js     # 简历模板
```

## 依赖

需要 Node.js 环境，部分功能可能需要 PDF 生成库（如 puppeteer、pdfkit）。
