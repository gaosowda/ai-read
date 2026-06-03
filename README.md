# AI 电子书阅读助手

基于纯 HTML/CSS/JS 构建的 AI 电子书阅读助手前端应用。零依赖，直接在浏览器中运行。

## 功能

- **📤 EPUB 上传**：拖拽或点击上传 .epub 文件，支持文件校验和进度反馈
- **📚 三栏阅读布局**：目录栏 + 正文区 + AI 面板
- **🤖 AI 阅读辅助**：
  - **导读**：价值锚点 / 认知桥梁 / 好奇心钩子
  - **思考问题**：理解类 / 反思类 / 联系类
  - **阅读建议**：基于用户目标生成个性化阅读建议
- **📱 响应式设计**：桌面三栏 / 平板两栏 / 手机抽屉模式
- **♿ 无障碍支持**：ARIA 标签、键盘导航、焦点指示器、WCAG AA 对比度
- **🎨 动效**：面板折叠/卡片进入/骨架屏/Toast 通知

## 技术栈

- 纯 HTML/CSS/JS（ES Modules）
- 零构建工具、零 npm 依赖
- Mock API 层（可替换为真实后端）

## 快速开始

```bash
# 方式 1：使用 Python
python -m http.server 8080

# 方式 2：使用 Node.js
npx serve .

# 方式 3：使用 VS Code Live Server 插件
```

然后在浏览器打开 http://localhost:8080

## 项目结构

```
ai-ebook-reader/
├── index.html              # 单页入口
├── css/
│   ├── variables.css       # CSS 自定义属性（色彩/排版/间距）
│   ├── reset.css           # CSS Reset
│   ├── upload.css          # 上传页样式
│   ├── reader.css          # 阅读页三栏布局 + 顶栏
│   ├── components.css      # 组件（AI面板/卡片/Toast/按钮）
│   └── responsive.css      # 响应式 @media 查询
├── js/
│   ├── store.js            # 状态管理（发布/订阅）
│   ├── mockData.js         # Mock 数据（《思考，快与慢》）
│   ├── mockApi.js          # Mock API 层
│   ├── upload.js           # 上传页控制器
│   ├── reader.js           # 阅读页控制器
│   ├── utils.js            # 工具函数
│   └── app.js              # 应用入口
└── README.md
```

## 调试

在浏览器控制台中可用：

```js
// 查看当前状态
__store.getState()

// 模拟错误
__mockApi.simulateError('AI_TIMEOUT')
__mockApi.simulateError('PARSE_ERROR')

// 清除错误模拟
__mockApi.clearSimulation()
```

## 设计规范

遵循 [AI 电子书阅读助手 UI 设计文档](https://github.com) — 包含完整的色彩系统、排版规范、组件规格、状态机设计和交互流程。

## Mock 数据

使用丹尼尔·卡尼曼的《思考，快与慢》作为 Mock 书籍数据，包含 8 个章节的完整内容和预写的 AI 回复。

## License

MIT
