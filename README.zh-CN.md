# Petite Grace

在小雅阅读课件、观看视频、整理获准下载的资料。笔记和复习卡片保存在本机。

[Assurance v0.8.1](https://github.com/styayur/petite-grace/releases/tag/v0.8.1) · [English](README.md) · [更新日志](CHANGELOG.md)

打开课程时默认隐形。以下截图使用合成课程。

## 安装和唤起

任选一种方式。下载后可对照 [SHA-256 清单](https://github.com/styayur/petite-grace/releases/download/v0.8.1/SHA256SUMS.txt) 核验文件。

- 用户脚本。使用脚本管理器打开 [安装链接](https://github.com/styayur/petite-grace/releases/download/v0.8.1/petite-grace.user.js)。正式版通过 GitHub Latest 检查更新，升级前请先备份记录。
- Chrome。解压 [Chrome 扩展 ZIP](https://github.com/styayur/petite-grace/releases/download/v0.8.1/petite-grace-v0.8.1-chrome.zip)。在 `chrome://extensions` 开启开发者模式，选择「加载已解压的扩展程序」，指定包含 manifest.json 的目录。升级时替换同目录中的文件，点击重新加载，然后刷新课程页。Edge 的对应入口为 `edge://extensions`，尚未验证。
- 卸载前按需备份，在资料库清除本地数据，再从管理器移除脚本或扩展并刷新。单独卸载不会清除站点数据。

登录小雅后按 **Alt + G** 搜索命令，按 **Alt + Shift + G** 直接打开工作区。输入框和中文输入法组合输入期间暂停唤起。冲突时可用脚本菜单或扩展图标，再进入「快捷键与帮助」换键。双端同时安装时扩展优先。先关闭当前工作区，再使用另一端的入口切换。

![命令面板](docs/assets/screenshots/palette.png)

方向键选择，Enter 打开，Esc 逐层退出。工作区中 F 切换专注模式，R 打开复习。PDF 支持单列或双列连续阅读、搜索、缩放、划线、书签和进度恢复。视频支持时间戳笔记，可在浏览器支持且获准访问时播放 MP4 和 HLS。PPTX 仅作基础预览，复杂图表、公式、字体和动画可能无法还原。

![扩展工作区与合成课程](docs/assets/screenshots/extension.png)

## 课程归档与增量下载

1. 在「课程归档」检查路径。默认保留平台顺序，优先使用显式顺序字段，缺失时按响应顺序回退。可切换中文、阿拉伯数字和罗马数字自然排序或本地自定义顺序。
2. 用章节、文件名、格式、大小、日期和变化状态缩小范围。下载只处理当前筛选中勾选的文件。多选章节时先清空，逐章加入，再清除章节筛选核对范围。
3. 点击「开始下载」。默认 ZIP 分卷，可改为原文件。只接受平台明确允许下载的文件。无法核实或仅预览时请回到平台处理。ZIP 和浏览器下载单文件上限为 64 MiB，大文件可选择原文件并指定保存目录。只保留本卷成功下载的文件及其所在目录，按实际下载大小合卷，每卷最多 64 MiB 文件内容、500 项。浏览器可能要求允许连续下载。可用时请主动选择保存目录。
4. 如果启用了 `_Grace` 清单，解压后在解压目录运行 `sha256sum -c _Grace/checksums.sha256`。浏览器接收下载请求后请核对实际保存结果。关闭页面或面板会中断当前卷，下次打开可恢复未完成项或仅重试失败项，文件从头下载。
5. 首次按需建立本地索引。之后先刷新目录并查看新增、更新、移动、改名和待复核项，核实后再更新快照。未检出不代表资源已删除。资料库支持按路径搜索、收藏筛选和查看下载记录。

[归档预览](docs/assets/screenshots/archive.png) · [传输结果](docs/assets/screenshots/completed.png) · [本地资料库](docs/assets/screenshots/library.png)

## 数据与排障

「资料库 → 备份、迁移与清除」可导出 JSON，导入时先查看新增与冲突数量。已存在的标识保留本机版本。请保存原始备份，核对无误后再清理。双端在同一浏览器配置和站点下共享 IndexedDB，站点脚本可能读取学习记录。不同账号请使用不同浏览器配置。旧版曾将外部密钥保存在站点数据库，本版仅在内存中使用，关闭工作区即清除内存密钥。常规备份排除服务商设置、凭据、密钥、AI 缓存和临时地址。

**可选的 AI 辅助。** 所有服务默认关闭。「发现模型」会联系配置的服务商。勾选同意后，点击提示、解析或答案核对，可能会发送当前题目、选项、你的作答草稿和平台提供的参考答案，即使参考答案仍处于折叠状态。首选服务无法响应时，其他已启用的服务也可能收到同一请求。每次发送前请检查草稿，只启用你愿意向其提供这些内容的服务。

无法加载时先确认平台登录和原生访问权限。链接过期请刷新目录，限流时稍后重试。大文件预览请求在 120 秒后超时。遇到「signal timed out」时可等待网络恢复，切换到其他资料再重新打开。实测一份课件能在脚本端预览，扩展端曾遇超时和请求受阻。此时请回到平台预览。跨域限制、DRM、失效资源和仅预览资源不能保证下载。遇到存储失败请先备份，检查磁盘与站点配额。

[权限与运行机制](docs/architecture/0009-duplex.md) · [兼容性](docs/compatibility/browser-matrix.md) · [隐私](PRIVACY.md) · [安全](SECURITY.md) · [版本](docs/VERSIONING.md) · [AGPL-3.0-only](LICENSE) · [授权范围](LICENSING.md) · [第三方声明](THIRD_PARTY_NOTICES.md)

从源码构建请使用 Node.js 24，依次执行 `npm ci` 和 `npm run build`。扩展采用手动加载，尚未在 Chrome 应用商店上架。
