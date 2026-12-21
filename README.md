# 墨排 · MOPAI

[![CI](https://github.com/Ele-Cat/mopai/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/Ele-Cat/mopai/actions/workflows/ci.yml) · [下载 Windows 版本](https://github.com/Ele-Cat/mopai/releases) · [手动打包](https://github.com/Ele-Cat/mopai/actions/workflows/release.yml)

Windows 桌面排版工作台。Tauri 2、Vue 3、TypeScript、Vite、Tailwind CSS 4、Tiptap 3。无需登录，核心功能在本机运行。

## 使用

1. 点击「试用示例」查看效果，或将 UTF-8 编码的 Markdown、TXT 文件拖到原稿区。Markdown 首行 `# 标题` 导入时会提取至标题栏。也可以直接粘贴富文本，或在 Markdown 模式编辑。
2. 公众号：在右侧「排版样式」选择模板、文章背景与基础排版，在「组件」按预览图组合章节、列表、引用、导读等，进入「文案」填写封面和作者信息，在「细节设置」调整关键词、间距等。使用「复制到公众号」或旁边的菜单导出。公众号后台可能过滤内嵌图片、链接与部分样式，务必在发布前预览。未随文章提供的外部或相对路径图片请重新插入本地文件。
3. 小红书：按实际高度分页，分隔线 `---` 强制另起一页；选择画幅、封面、背景与个人水印。批量导出会在选定目录中新建带时间戳的文件夹，写入 PNG 和发布文案。文案由原稿提取，不执行 AI 改写。
4. 按 Ctrl+, 打开偏好设置，用左侧分类或 ↑ / ↓ 切换，Esc 关闭。通用设置可切换外观、恢复栏宽、选择桌面端关闭行为；预览设置与工作台同步；草稿与保存可调整自动保存间隔；配置管理可导出或导入 JSON 备份。草稿和图片独立于配置保存。外部剪贴板和手动导出的文件由系统管理。

**关于与更新**：v0.1.0 用户需要先从 [GitHub Releases](https://github.com/Ele-Cat/mopai/releases) 手动安装一次支持更新的版本。按 Ctrl+, 进入「关于与更新」，可手动检查、查看更新日志，或关闭默认开启的启动检查。启动检查会向 GitHub 请求最新正式版清单，不上传原稿、图片或偏好；离线时仍可编辑。点「稍后提醒」后下次启动再提示；跳过某一版后仍可手动查看并恢复提醒。

- Windows x64 安装版：点击「下载更新」，通过签名及版本校验后确认安装。未保存时会先提示保存，取消保存或写入失败都会中止安装。安装后自动重启，已保存的文章可在草稿箱或原文件中打开。
- 免安装版或无法确认安装位置时：点击「前往下载」，下载新版 `Portable.zip`，退出墨排后解压替换程序。无需删除配置或数据目录。

**公众号排版**：内置模板默认应用整套样式，开启「换模板时只替换主题」后只更新配色、字体、间距和背景。主题、组件、文案三类预设可分别命名、保存、应用和删除。个人完整模板保留主题、组件和细节；作者与封面文案使用独立文案预设。文案预设不会替换原稿标题和图片。关键词用逗号分隔；匹配正文、列表、引用中的连续文字，跳过代码与标题。图片图注来自图片描述。

**公众号草稿与发布**：头图、副标题、标签、作者、互动文案、关键词随 `.mopai` 保存。只有手动保存文案预设时才将文案写入配置。公众号 HTML 和长图包含这些排版内容，Markdown 和小红书仍使用原稿。微信可能过滤纹理、渐变和阴影，复制前可查看「排版检查」。

**图片附件**：选择或拖入多张图片后，在左栏底部展开「图片附件」。缩略图按文件去重，点击定位到第一处引用，悬停放大。可再次插入、替换或删除第一处引用、收藏到素材库。删除引用后图片仍可撤销，手动「清理未使用」会释放未引用的图片，之后撤销无法找回已清理的文件。

**图片与表情**：点击编辑工具栏的笑脸，选择分类后点「导入图片」或「导入文件夹」。支持 PNG、JPG、WebP 和 GIF（单张上限 64 MB），相同文件按内容去重。可搜索、收藏、查看最近使用记录，在批量管理中移动或删除素材。点击素材按底部选择插入行内表情、原图或指定宽度。素材导入后与原文件、已插入的文章图片相互独立。桌面端默认使用应用本地数据目录中的 `墨排素材库`，可切换到指定文件夹下的同名库（原库保留，不自动搬迁）。网页预览使用当前浏览器的 IndexedDB。

**图片编辑**：在富文本中选中图片，拖动角标调整宽度，或点击工具栏中的尺寸按钮设置比例、圆角和图片描述。块级图片支持左、中、右对齐。Markdown 兼容普通图片；`![配图](images/photo.jpg){width=50% align=center radius=8}` 和 `![表情](images/smile.gif){width=24px inline}` 是墨排的扩展语法。其他 Markdown 工具可能将花括号作为普通文本显示。GIF 在素材库、草稿和 HTML 中保留原始数据，PNG 导出为静态画面。

**草稿文件**：按 Ctrl+S 保存为 `.mopai`（一个文件，包含当前文章的富文本、Markdown 模式下的源码、本地图片、背景图、平台以及两套排版参数）。桌面端首次选择保存路径后可直接更新文件；Ctrl+Shift+S 另存为。用 Ctrl+O 打开，或拖回工作台。通过 `npm run package` 生成的 Windows 安装包会注册 `.mopai` 文件关联，安装后可双击打开。网页预览版通过浏览器下载。从草稿箱或拖放恢复后首次保存需重新选择位置。

**本机草稿箱**：手动保存会同时记录本地版本，支持按名称、标题和正文搜索、复制、重命名及恢复最近 10 个版本。删除草稿箱记录不会删除磁盘上另存的文件。自动保存默认关闭，开启后按需每 15 秒、30 秒（默认）、1 分钟或 5 分钟写入本机草稿箱；外部文件仍需手动保存。意外退出后可从草稿箱恢复至最近一次保存。草稿箱使用本机 WebView 或浏览器的 IndexedDB，开发版与正式版可能使用不同存储，清除站点数据前请先另存文件。

**保存 Markdown 和图片**：选图、拖入、粘贴的图片在正文中显示为 `![图片](images/照片.png)` 等相对路径，点击公众号或小红书右下角「更多导出选项 → 导出 Markdown」，纯文本保存为 `.md`，含本地图片时保存为 ZIP（`article.md` 和 `images/`）。用「导入文件」直接打开墨排导出的 ZIP，可恢复这些图片。仅复制 Markdown 文字不会带走图片。Markdown 导出不包含主题或编辑历史。

**工作台**：默认窗口 1440 × 900，编辑、预览、样式三栏宽度为 600、500、338 像素，另有两条分隔线。拖动分隔线调整宽度，双击任意分隔线或点击「文件 → 恢复默认布局」重置。顶部显示标题与保存状态，点击「保存」旁的箭头可另存为，清空原稿在「文件」菜单中。

**编辑与预览**：编辑工具栏左侧提供撤销和重做，段落和低频格式可从下拉菜单选取；底部大纲支持章节跳转，点击进度可返回顶部。预览区支持普通、手机、电脑三种阅读宽度和小红书图卡网格。偏好设置里可切换预览背景，样机与背景不参与发布和导出。

公众号预览底部的「同步滚动」默认设为「双向同步」，左右任意一侧滚动时另一侧跟随。选择「预览跟随」仅由原稿带动预览，选择「关闭同步」可分别滚动。富文本和 Markdown 优先按正文段落对齐，无法匹配时按滚动比例定位。

桌面版默认在点击关闭按钮或按 Alt+F4 时收起到系统托盘，保留当前编辑内容。单击墨排托盘图标可恢复窗口，右键可打开偏好设置或退出墨排。若希望关闭窗口时直接退出，请在「偏好设置 → 点击关闭按钮时」选择「直接退出程序」。

键盘：Ctrl+S 保存，Ctrl+Shift+S 另存为，Ctrl+O 导入，Ctrl+1 / 2 切换平台，Ctrl+Shift+C 复制当前结果，Ctrl+E 导出 HTML 或全部图卡，Ctrl+, 偏好设置，F11 专注，Esc 返回。

## 开发

Windows 需要 Node.js 22.12+、Rust MSVC、Visual Studio C++ 构建工具、WebView2。

- `npm ci` 安装依赖
- `npm run dev` 启动网页开发预览（http://localhost:1420）
- `npm run tauri dev` 启动桌面端
- `npm run build` 运行类型检查并构建前端
- `npm run smoke` 在本机 Chrome 无头环境验证构建产物（会使用剪贴板）
- `npm run package` 生成 NSIS 安装包，输出到 `src-tauri/target/release/bundle/nsis/`
- `npm run check` 先检查类型并构建，再运行冒烟测试

## 前端结构

`@/` 指向 `src/`。从 `App.vue` 进入 `views/workspace/WorkspaceView.vue`，工作台负责组合面板、连接事件，并为预览与导出共享一份渲染结果。

- `features/materials/`：素材库、附件栏、图片浮动工具栏。`utils/picture.ts` 统一图片属性、样式和 Markdown 语法。
- `features/drafts/`：草稿格式、保存状态、版本管理与草稿箱。桌面端由 `src-tauri/src/drafts.rs` 在目标目录写入临时文件再替换。
- `features/editor/`：Tiptap 编辑器、Markdown 同步、文件导入和工具栏。`types/document.ts` 定义原稿类型，`utils/document.ts` 处理文本转换。
- `features/preview/`：平台切换、空状态、缩放和预览状态。`features/styling/` 管理模板与通用排版参数；`features/settings/` 管理偏好设置弹窗。
- `features/wechat/`：公众号内联 HTML 渲染、兼容性检查、模板和组件。`features/xiaohongshu/`：图卡渲染、DOM 测量分页、模板和组件。
- `components/`：公共控件与布局组件。`composables/`：窗口、布局、快捷键、主题、消息和导出调度。`services/` 封装剪贴板、文件、图片生成和配置存储。
- `config/`：样式与配置校验、默认值、字体和平台组件映射。`styles/`：主题变量、基础样式、布局和公共控件；组件专属样式随组件维护。

**状态与存储**：`stores/document.ts` 维护当前原稿，保存时生成独立的草稿快照。`stores/settings.ts` 只写入通过 `config/schema.ts` 校验的配置和个人模板。桌面端使用 Tauri Store（`studio.mopai.desktop`，`settings.json`），网页预览使用 `localStorage` 的 `mopai.settings`。

**扩展平台**：在 `features/` 下实现渲染、模板、预览、设置和操作组件；在 `config/` 补充配置校验与默认值，并在 `platforms.ts` 注册组件。再接入模板选择、预览计算、导出和快捷键，补充 `smoke.mjs` 回归场景。

## GitHub Actions 打包与发布

- 推送到 `master` 或向它提交 PR 时，[CI](https://github.com/Ele-Cat/mopai/actions/workflows/ci.yml) 在 Windows x64 上校验版本，执行 `npm ci`、`npm run check` 和 `cargo test --locked --manifest-path src-tauri/Cargo.toml`。使用托管环境预装的 Chrome、MSVC 和 Rust，通过 Actions 缓存 npm 下载和 Cargo 编译依赖。
- 测试包：在 [Windows Build](https://github.com/Ele-Cat/mopai/actions/workflows/release.yml) 选择 **Run workflow**，选择分支后运行。在该次运行的 Artifacts 中下载 `Mopai-Windows-x64`（保留 14 天）。手动运行只生成测试包，即使选中标签也不会发布。
- 正式版：在准备发布的提交上创建并推送 `v主版本.次版本.修订号` 标签。只有新推送的稳定版标签才触发发布；版本必须与项目一致。检查、打包和 SHA256 校验成功后，工作流使用 GitHub 自动提供的 `GITHUB_TOKEN` 创建 Release 并生成说明。仅发布任务申请 `contents: write`，需要仓库允许 Actions 写入发布内容。推送标签会直接发布，请先验证测试包。
- 当前版本首次发布可直接运行 `npm run version:check` 核对版本。后续迭代用 `npm run version:patch`、`npm run version:minor` 或 `npm run version:major` 同步更新前端、Tauri、Rust、锁文件和本地备用安装器。脚本只修改文件，请提交版本修改后再打标签。例如版本为 `0.1.0` 时，标签为 `v0.1.0`。

### 更新签名与首次发布

1. 正式签名公钥已固定在 `src-tauri/tauri.conf.json`。本机使用当前 Windows 账户的 `%USERPROFILE%\.tauri\mopai` 目录保存 `updater.key`、`updater.key.pub` 与 DPAPI 加密的 `password.dpapi`。请将私钥、对应密码和公钥安全备份到独立的加密存储；DPAPI 文件绑定本机账户，单独复制到另一台机器无法作为密码备份。切勿将密钥或密码提交、打印到日志或发到聊天中。丢失签名密钥将使已安装客户端无法信任后续更新。
2. 在可信的本机使用已授权管理仓库 Secrets 的 GitHub CLI，运行 `./scripts/configure-updater.ps1`，写入 `Ele-Cat/mopai` 的 Actions Secrets：`TAURI_SIGNING_PRIVATE_KEY`（加密私钥文件内容）和 `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`（对应密码）。脚本校验公钥，拒绝覆盖同名项。仅稳定版标签构建使用这两个值。缺失、签名错误或版本不符时停止发布；普通 CI 和手动测试包无需私钥。
3. 编写 `releases/<版本>.md` 作为客户端纯文本更新说明，缺省时显示版本和更新日志提示。正式构建合并 `src-tauri/updater.conf.json`，执行 `node scripts/package-windows.mjs --signed`，用内置公钥校验安装文件与版本。发布后确认 [latest.json](https://github.com/Ele-Cat/mopai/releases/latest/download/latest.json) 指向本次标签下的 `windows-x86_64` 安装程序。仅有 v0.1.0 的 Release 不包含此清单。

发布文件为 `Mopai-<版本>-Windows-x64-Setup.exe`、`Mopai-<版本>-Windows-x64-Portable.zip`、安装包签名 `.exe.sig`、`latest.json` 和 `SHA256SUMS.txt`。可用 PowerShell 的 `Get-FileHash <文件路径> -Algorithm SHA256` 核对下载内容。Tauri 更新签名供客户端验证安装包。当前未使用 Windows 代码签名，系统可能提示未知发布者。免安装版解压后运行 `mopai.exe`，需要 WebView2，仍使用系统应用数据目录，不会注册文件关联。

## 本机发布文件

`release/mopai.exe` 可直接启动；`release/Mopai-<版本>-x64-Setup.exe` 为本机 NSIS 3.11 制作的简体中文安装程序，要求 Windows x64 已具备 WebView2 Runtime。安装至当前用户的程序目录，生成开始菜单和桌面快捷方式。

如果机器未配置 SDK，`package-windows.cmd` 可用 vswhere 启动 VS Developer Command Prompt，并读取 `src-tauri/target/sdk/c` 下的 SDK（Microsoft.Windows.SDK.CPP 与 Microsoft.Windows.SDK.CPP.x64 10.0.26100.7705，来自 NuGet）。若 Tauri 默认 NSIS 工具下载超时，可以在生成 release 可执行文件后直接用本机 `makensis.exe installer.nsi` 打包，输出至 `release/`。
