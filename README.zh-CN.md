# Petite Grace

在小雅教学平台（`*.ai-augmented.com`）阅读课件、观看视频、标注并复习。用户脚本仅处理你已获授权访问的课程资源。

[安装 0.7.0](https://github.com/styayur/petite-grace/releases/download/v0.7.0/petite-grace.user.js) · [发行说明](docs/releases/v0.7.0.md) · [English](README.md)

Archivum 在 Chrome for Testing 的一门真实课程中完成脚本注入验收。脚本管理器安装和升级仍待单独验证。自动更新跟随 GitHub 最新稳定版。

[架构设计](docs/architecture/0007-foundation.md) · [更新日志](CHANGELOG.md)

![课程阅读工作区](docs/assets/screenshots/workspace.png)

## 安装

1. 安装 Tampermonkey、ScriptCat 或兼容的 Chromium 用户脚本管理器。
2. 从 GitHub Releases 安装 `petite-grace.user.js`。
3. 登录小雅平台并打开课程页面。
4. 按 Alt+G 打开命令面板，或按 Alt+Shift+G 直接进入学习工作区。按 Esc 退出。快捷键冲突时，从脚本管理器菜单打开面板并选择「快捷键与帮助」。

## 核心能力

- 章节树与资源树分离的课程导航，支持平台顺序、中文/阿拉伯数字自然排序和本地自定义顺序
- 长资源标题多行显示与展开，左右面板可调整宽度并记忆
- 加密资源地址解析、签名 CDN 校验和受权 CORS 回退
- PDF 单列/双列连续滚动阅读、文本层、搜索、缩放与进度恢复
- MP4、原生 HLS 与 hls.js 视频播放，支持倍速、全屏、画中画和进度恢复
- PPTX 基础离线预览，明确提示不支持的复杂版式
- 划线、短注释、集中标注侧栏与导入导出
- 自备 API Key，可选 Groq、OpenRouter、Gemini 和 OpenAI-compatible Provider
- 本地优先的复习卡片与简单 SM-2 风格调度
- Shadow DOM UI 隔离，不覆盖宿主页面全局样式
- 默认不上传课程内容，不保存登录 Cookie，不把 Bearer Token 附加到外域下载地址

## 课程归档与资料库

按 Alt+G，选择「下载与归档」。默认采用平台顺序与 ZIP 分卷。开始前核对勾选范围。每卷可含 64 MiB 文件数据，较大的文件可选择原文件并指定目录。浏览器接管下载后请自行确认落盘。关闭页面会中断任务，重新打开后可手动恢复。已保存的卷会跳过，未完成的文件从头开始。

按需建立索引，再次打开时按新增、更新、移动或改名筛选。仅预览文件不可下载。解压后在目录内执行 `sha256sum -c _Grace/checksums.sha256`。

[归档设计](docs/architecture/0008-archives.md) · [课程归档](docs/assets/screenshots/archive.png) · [资料库](docs/assets/screenshots/library.png)

## 开发

```bash
npm ci
npm run dev
npm run test
npm run test:e2e
npm run build
```

构建产物：`dist/petite-grace.user.js`。

## 隐私与安全

- 登录凭证只在当前页面会话中临时使用，不写入日志、导出文件或 IndexedDB。
- 外部 AI 请求必须由用户显式启用，并且只发送当前题目或明确选择的最小上下文。
- 外部服务的 API Key 仅保存在当前页面内存，默认不进入数据导出。
- 第三方课件预览默认关闭。
- 详见 [PRIVACY.md](PRIVACY.md) 与 [SECURITY.md](SECURITY.md)。

## 已知限制

- 小雅 API 可能随平台升级变化；未验证的真实平台路径会明确标记为 `NOT_VERIFIED`。
- PPTX 当前提供基础文本、形状与图片渲染；动画、SmartArt、复杂图表、公式与字体替换不保证还原。
- Chromium 自动化测试已通过；完整兼容矩阵见 [docs/compatibility/browser-matrix.md](docs/compatibility/browser-matrix.md)。

## 许可证

[AGPL-3.0-only](LICENSE)。[授权范围](LICENSING.md)。第三方依赖和参考项目说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
