# 架构设计文档

## 概述

Resume Tool v2.0 是一个采用多种设计模式的简历优化与诊断工具，采用前后端分离架构。

## 架构图

```
┌─────────────────────────────────────────────────────────┐
│                    Vue 3 Frontend                       │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐     │
│  │Dashboard│ │ Editor  │ │Templates│ │ History │     │
│  └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘     │
│       └───────────┴───────────┴───────────┘           │
│                        │                               │
│                      Axios                             │
└────────────────────────┼───────────────────────────────┘
                         │
┌────────────────────────┼───────────────────────────────┐
│                  Express Server                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │                  API Routes                     │   │
│  └─────────────────────────────────────────────────┘   │
│                        │                               │
│  ┌─────────────┬───────┴────────┬──────────────┐     │
│  │             │                 │              │     │
│  ▼             ▼                 ▼              ▼     │
│ ┌────────┐ ┌─────────┐    ┌──────────┐ ┌──────────┐  │
│ │Service │ │ Pattern │    │  Models  │ │   Utils  │  │
│ │ Layer  │ │  Layer  │    │          │ │          │  │
│ └────────┘ └─────────┘    └──────────┘ └──────────┘  │
│                                                          │
└─────────────────────────┬──────────────────────────────┘
                          │
                          ▼
                  ┌─────────────┐
                  │  SQLite DB  │
                  └─────────────┘
```

## 设计模式

### 1. 单例模式 (Singleton)

**ConfigManager** - 配置管理器

```javascript
const config1 = new ConfigManager();
const config2 = new ConfigManager();
console.log(config1 === config2); // true
```

- 集中管理所有配置
- 配置文件热加载
- 防止重复创建实例

### 2. 工厂模式 (Factory)

**ResumeFactory** - 简历工厂

```javascript
const factory = new ResumeFactory();
const resume = factory.create({ name: '张三', title: '工程师' });
const fromFile = await factory.createFromFile('resume.pdf');
```

**TemplateFactory** - 模板工厂

```javascript
const factory = new TemplateFactory();
const template = factory.getById(1);
const modern = factory.getByCategory('modern');
```

### 3. 策略模式 (Strategy)

**StrategyContext** - 策略上下文

```javascript
// 优化策略
const context = new StrategyContext();
context.setStrategy('optimize', { templateId: 1, industry: 'IT' });
const result = await context.execute(resumeContent);

// 诊断策略
const result = await StrategyContext.quickDiagnose(content, { industry: 'IT' });
```

- 统一接口
- 算法可替换
- 易于扩展新策略

### 4. 观察者模式 (Observer)

**EventManager** - 事件管理器

```javascript
const eventManager = new EventManager();

// 订阅事件
eventManager.on(EVENTS.RESUME_OPTIMIZE_COMPLETE, (data) => {
  console.log('简历优化完成:', data.resumeId);
});

// 发布事件
eventManager.emit(EVENTS.RESUME_OPTIMIZE_COMPLETE, { resumeId: 123 });
```

预定义事件：
- `resume:optimize:start/complete/error`
- `resume:diagnose:start/complete/error`
- `pdf:generate:start/complete/error`
- `stats:update`

## 服务层

| 服务 | 职责 |
|------|------|
| AIService | AI API 调用封装 |
| PDFService | PDF 生成 |
| FileService | 文件处理 |
| DatabaseService | SQLite 封装 |

## 数据库设计

### resumes 表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键 |
| name | TEXT | 姓名 |
| title | TEXT | 职位 |
| content | TEXT | 原始内容 |
| optimized_content | TEXT | 优化后内容 |
| template_id | INTEGER | 模板ID |
| industry | TEXT | 行业 |
| status | TEXT | 状态 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

### diagnoses 表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键 |
| resume_id | INTEGER | 简历ID |
| content | TEXT | 诊断内容 |
| score | INTEGER | 分数 |
| suggestions | TEXT | 建议(JSON) |
| created_at | DATETIME | 创建时间 |

### statistics 表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键 |
| action | TEXT | 操作类型 |
| resume_id | INTEGER | 简历ID |
| created_at | DATETIME | 创建时间 |

## 扩展指南

### 添加新模板

1. 在 `src/utils/templates.js` 添加模板配置
2. 在前端 `Templates.vue` 添加预览颜色

### 添加新策略

1. 在 `src/patterns/strategy/` 创建新策略类
2. 继承 `Strategy` 基类
3. 在 `StrategyContext` 注册

### 添加新事件

1. 在 `EventManager.js` 添加事件常量
2. 在相应位置 `emit` 事件
3. 在需要的地方 `on` 订阅
