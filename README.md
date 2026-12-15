# 墨排 · MOPAI

Windows 桌面排版工作台。Tauri 2、Vue 3、TypeScript、Vite、Tailwind CSS 4、Tiptap 3。无需登录，核心功能在本机运行。

## 使用

1. 点击「试用示例」查看效果，或将 UTF-8 编码的 Markdown、TXT 文件拖到原稿区。Markdown 首行 `# 标题` 导入时会提取至标题栏。也可以直接粘贴富文本，或在 Markdown 模式编辑。
2. 公众号：选择模板、文章类型，在「细节设置」组合章节、引用、导读和文末签名。使用「复制到公众号」或旁边的菜单导出。公众号后台可能过滤内嵌图片、链接与部分样式，务必在发布前预览。外部和相对路径图片请重新插入本地文件。
3. 小红书：按实际高度分页，分隔线 `---` 强制另起一页；选择画幅、封面、背景与个人水印。批量导出会在选定目录中新建带时间戳的文件夹，写入 PNG 和发布文案。文案由原稿提取，不执行 AI 改写。
4. 当前设置可存为个人模板，偏好设置里可备份 JSON。文章、图片、编辑历史不写入应用配置，关闭窗口即丢弃。保留原稿请先另存或复制。外部剪贴板和手动导出的文件由系统管理。

键盘：Ctrl+O 导入，Ctrl+1 / 2 切换平台，Ctrl+Shift+C 复制当前结果，Ctrl+E 导出 HTML 或全部图卡，Ctrl+, 偏好设置，F11 专注，Esc 返回。

## 开发

Windows 需要 Node.js 22.12+、Rust MSVC、Visual Studio C++ 构建工具、WebView2。

- `npm ci` 安装依赖
- `npm run tauri dev` 启动桌面端
- `npm run build` 运行类型检查并构建前端
- `npm run smoke` 在本机 Chrome 无头环境验证构建产物（会使用剪贴板）
- `npm run package` 生成 NSIS 安装包，输出到 `src-tauri/target/release/bundle/nsis/`

桌面配置由 Tauri Store 管理，应用标识为 `studio.mopai.desktop`。网页开发预览只将同一份白名单配置写入 localStorage。`src/document.ts` 定义内容转换；`src/wechat.ts` 为独立内联 HTML 渲染与检查；`src/cards.ts` 测量和生成图卡；`src/output.ts` 处理剪贴板与文件导出。所有排版规则均在本地实现。

## 本机发布文件

`release/mopai.exe` 可直接启动；`release/Mopai-0.1.0-x64-Setup.exe` 为本机 NSIS 3.11 制作的简体中文安装程序，要求 Windows x64 已具备 WebView2 Runtime。安装至当前用户的程序目录，生成开始菜单和桌面快捷方式。

如果机器未配置 SDK，`package-windows.cmd` 可用 vswhere 启动 VS Developer Command Prompt，并读取 `src-tauri/target/sdk/c` 下的 SDK（Microsoft.Windows.SDK.CPP 与 Microsoft.Windows.SDK.CPP.x64 10.0.26100.7705，来自 NuGet）。若 Tauri 默认 NSIS 工具下载超时，可以在生成 release 可执行文件后直接用本机 `makensis.exe installer.nsi` 打包，输出至 `release/`。
