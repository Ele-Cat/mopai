# 墨排 · MOPAI

[![CI](https://github.com/Ele-Cat/mopai/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/Ele-Cat/mopai/actions/workflows/ci.yml) · [下载桌面版](https://github.com/Ele-Cat/mopai/releases) · [手动打包](https://github.com/Ele-Cat/mopai/actions/workflows/release.yml)

面向 Windows、macOS 和 Linux 的桌面排版工作台。Tauri 2、Vue 3、TypeScript、Vite、Tailwind CSS 4、Tiptap 3。无需登录，核心功能在本机运行。

## 安装

从 [GitHub Releases](https://github.com/Ele-Cat/mopai/releases/latest) 下载。以下为 v0.1.2 起的打包方案；如最新正式版仍为 v0.1.1，暂时只有 Windows x64。

| 系统 | Intel / AMD | ARM | 首次安装 |
| --- | --- | --- | --- |
| Windows | x64 | ARM64 | 运行对应的 `Setup.exe`，安装到当前用户目录。需要 WebView2。 |
| macOS 13.3+ | x64 | Apple Silicon | 打开 `.dmg`，将 Mopai 拖入「应用程序」，推出磁盘映像后再启动。 |
| Ubuntu / Debian 系 | amd64 | arm64 | 使用软件中心或 `sudo apt install ./文件名.deb`。 |
| Fedora 等 RPM 发行版 | x86_64 | aarch64 | 使用软件中心或 `sudo dnf install ./文件名.rpm`。 |

Linux 安装包在 Ubuntu 24.04 上构建，依赖兼容的 glibc、WebKitGTK 4.1 等系统库，较老的发行版可能无法安装。若中文显示为方框，请安装 Noto CJK 中文字体。Linux 下关闭窗口默认最小化，可在偏好设置中改为直接退出。macOS 默认收起到菜单栏。下文快捷键中的 Ctrl 在 Mac 上对应 Command（⌘）。

macOS 采用 Ad-Hoc 签名，未经 Apple 公证。首次打开可能被系统拦截；仅在确认来源和校验值后，按 [Apple 的说明](https://support.apple.com/zh-cn/102445) 在「系统设置 → 隐私与安全性」中允许该应用。Windows 未配置 Authenticode，可能提示未知发布者。

## 使用

1. 点击「试用示例」查看效果，或将 UTF-8 编码的 Markdown、TXT 文件拖到原稿区。Markdown 首行 `# 标题` 导入时会提取至标题栏。也可以直接粘贴富文本，或在 Markdown 模式编辑。
2. 公众号：在右侧「排版样式」选择模板、文章背景与基础排版，在「组件」按预览图组合章节、列表、引用、导读等，进入「文案」填写封面和作者信息，在「细节设置」调整关键词、间距等。使用「复制到公众号」或旁边的菜单导出。公众号后台可能过滤内嵌图片、链接与部分样式，务必在发布前预览。未随文章提供的外部或相对路径图片请重新插入本地文件。
3. 小红书：按实际高度分页，分隔线 `---` 强制另起一页；选择画幅、封面、背景与个人水印。批量导出会在选定目录中新建带时间戳的文件夹，写入 PNG 和发布文案。文案由原稿提取，不执行 AI 改写。
4. 按 Ctrl+, 打开偏好设置，用左侧分类或 ↑ / ↓ 切换，Esc 关闭。通用设置可切换外观、恢复栏宽、选择桌面端关闭行为；预览设置与工作台同步；草稿与保存可调整自动保存间隔；配置管理可导出或导入 JSON 备份。草稿和图片独立于配置保存。外部剪贴板和手动导出的文件由系统管理。

**关于与更新**：v0.1.0 用户需要先从 [GitHub Releases](https://github.com/Ele-Cat/mopai/releases) 手动安装一次支持更新的版本。按 Ctrl+, 进入「关于与更新」，可手动检查、查看更新日志，或关闭默认开启的启动检查。启动检查会向 GitHub 请求最新正式版清单，不上传原稿、图片或偏好；离线时仍可编辑。点「稍后提醒」后下次启动再提示；跳过某一版后仍可手动查看并恢复提醒。

- 在「关于与更新」中点击「下载更新」。签名和版本验证通过后再确认安装。未保存时会先提示保存，取消保存或写入失败都会中止安装。安装后重启，可在草稿箱或原文件中打开已保存的文章。
- 更新程序按应用架构选择 Windows 安装程序、macOS 应用归档或 Linux 对应的 DEB / RPM。Linux 可能提示管理员授权。无法确认安装位置、授权或安装失败时，可从发布页手动安装对应版本。
- 从 v0.1.2 起停止提供 Windows 免安装版。旧版可能仍提示下载 ZIP，请先保存原稿、退出墨排，再运行 Windows 安装程序，保留原应用数据目录。历史发布文件仍可访问。

**公众号排版**：内置模板默认应用整套样式，开启「换模板时只替换主题」后只更新配色、字体、间距和背景。主题、组件、文案三类预设可分别命名、保存、应用和删除。个人完整模板保留主题、组件和细节；作者与封面文案使用独立文案预设。文案预设不会替换原稿标题和图片。关键词用逗号分隔；匹配正文、列表、引用中的连续文字，跳过代码与标题。图片图注来自图片描述。

**公众号草稿与发布**：头图、副标题、标签、作者、互动文案、关键词随 `.mopai` 保存。只有手动保存文案预设时才将文案写入配置。公众号 HTML 和长图包含这些排版内容，Markdown 和小红书仍使用原稿。微信可能过滤纹理、渐变和阴影，复制前可查看「排版检查」。

**图片附件**：选择或拖入多张图片后，在左栏底部展开「图片附件」。缩略图按文件去重，点击定位到第一处引用，悬停放大。可再次插入、替换或删除第一处引用、收藏到素材库。删除引用后图片仍可撤销，手动「清理未使用」会释放未引用的图片，之后撤销无法找回已清理的文件。

**图片与表情**：点击编辑工具栏的笑脸，选择分类后点「导入图片」或「导入文件夹」。支持 PNG、JPG、WebP 和 GIF（单张上限 64 MB），相同文件按内容去重。可搜索、收藏、查看最近使用记录，在批量管理中移动或删除素材。点击素材按底部选择插入行内表情、原图或指定宽度。素材导入后与原文件、已插入的文章图片相互独立。桌面端默认使用应用本地数据目录中的 `墨排素材库`，可切换到指定文件夹下的同名库（原库保留，不自动搬迁）。网页预览使用当前浏览器的 IndexedDB。

**图片编辑**：在富文本中选中图片，拖动角标调整宽度，或点击工具栏中的尺寸按钮设置比例、圆角和图片描述。块级图片支持左、中、右对齐。Markdown 兼容普通图片；`![配图](images/photo.jpg){width=50% align=center radius=8}` 和 `![表情](images/smile.gif){width=24px inline}` 是墨排的扩展语法。其他 Markdown 工具可能将花括号作为普通文本显示。GIF 在素材库、草稿和 HTML 中保留原始数据，PNG 导出为静态画面。

**草稿文件**：按 Ctrl+S 保存为 `.mopai`（一个文件，包含当前文章的富文本、Markdown 模式下的源码、本地图片、背景图、平台以及两套排版参数）。桌面端首次选择保存路径后可直接更新文件；Ctrl+Shift+S 另存为。用 Ctrl+O 打开，或拖回工作台。桌面安装包声明 `.mopai` 文件关联，必要时可在系统中指定墨排打开。网页预览版通过浏览器下载。从草稿箱或拖放恢复后首次保存需重新选择位置。

**本机草稿箱**：手动保存会同时记录本地版本，支持按名称、标题和正文搜索、复制、重命名及恢复最近 10 个版本。删除草稿箱记录不会删除磁盘上另存的文件。自动保存默认关闭，开启后按需每 15 秒、30 秒（默认）、1 分钟或 5 分钟写入本机草稿箱；外部文件仍需手动保存。意外退出后可从草稿箱恢复至最近一次保存。草稿箱使用本机 WebView 或浏览器的 IndexedDB，开发版与正式版可能使用不同存储，清除站点数据前请先另存文件。

**保存 Markdown 和图片**：选图、拖入、粘贴的图片在正文中显示为 `![图片](images/照片.png)` 等相对路径，点击公众号或小红书右下角「更多导出选项 → 导出 Markdown」，纯文本保存为 `.md`，含本地图片时保存为 ZIP（`article.md` 和 `images/`）。用「导入文件」直接打开墨排导出的 ZIP，可恢复这些图片。仅复制 Markdown 文字不会带走图片。Markdown 导出不包含主题或编辑历史。

**工作台**：默认窗口 1440 × 900，编辑、预览、样式三栏宽度为 600、500、338 像素，另有两条分隔线。拖动分隔线调整宽度，双击任意分隔线或点击「文件 → 恢复默认布局」重置。顶部显示标题与保存状态，点击「保存」旁的箭头可另存为，清空原稿在「文件」菜单中。

**编辑与预览**：编辑工具栏左侧提供撤销和重做，段落和低频格式可从下拉菜单选取；底部大纲支持章节跳转，点击进度可返回顶部。预览区支持普通、手机、电脑三种阅读宽度和小红书图卡网格。偏好设置里可切换预览背景，样机与背景不参与发布和导出。

公众号预览底部的「同步滚动」默认设为「双向同步」，左右任意一侧滚动时另一侧跟随。选择「预览跟随」仅由原稿带动预览，选择「关闭同步」可分别滚动。富文本和 Markdown 优先按正文段落对齐，无法匹配时按滚动比例定位。

桌面版默认在点击关闭按钮或按 Alt+F4 时收起到系统托盘，保留当前编辑内容。单击墨排托盘图标可恢复窗口，右键可打开偏好设置或退出墨排。若希望关闭窗口时直接退出，请在「偏好设置 → 点击关闭按钮时」选择「直接退出程序」。

键盘：Ctrl+S 保存，Ctrl+Shift+S 另存为，Ctrl+O 导入，Ctrl+1 / 2 切换平台，Ctrl+Shift+C 复制当前结果，Ctrl+E 导出 HTML 或全部图卡，Ctrl+, 偏好设置，F11 专注，Esc 返回。

## 开发

需要 Node.js 22.12+ 和稳定版 Rust。按 [Tauri 开发环境说明](https://v2.tauri.app/zh-cn/start/prerequisites/) 安装平台依赖：Windows 使用 MSVC、Visual Studio C++ 构建工具和 WebView2；macOS 使用 Xcode 命令行工具；Linux 需要 WebKitGTK 4.1、OpenSSL、AppIndicator 和 librsvg 开发包等。

- `npm ci` 安装依赖
- `npm run dev` 启动网页开发预览（http://localhost:1420）
- `npm run tauri dev` 启动桌面端
- `npm run build` 运行类型检查并构建前端
- `npm run smoke` 在本机 Chrome 无头环境验证构建产物（会使用剪贴板）
- `npm run package` 按当前系统生成 NSIS、APP + DMG 或 DEB + RPM，默认输出到 `src-tauri/target/release/bundle/`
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
- 测试包：在 [Desktop Build](https://github.com/Ele-Cat/mopai/actions/workflows/release.yml) 选择 **Run workflow**，选择分支后运行。在 Artifacts 中下载 `Mopai-Desktop`（保留 14 天）。手动运行使用一次性密钥验签，包含 `TEST-ONLY.pub`，不会发布。客户端仍内置正式公钥，不能用测试清单给正式用户推送更新。Actions 下载时使用的 ZIP 只用于传输构建产物。
- 正式版：先等 `master` 上目标提交的推送 CI 通过，再推送指向该提交的稳定标签 `v主版本.次版本.修订号`。工作流检查版本并复用同一 SHA 的 CI 结果；若未通过，发布会停止。六个构建任务并行生成八个安装包和两份 macOS 更新归档。全部成功后统一签名、验签和校验 SHA256，再创建一个含分类下载链接的 GitHub Release。只有发布任务申请 `contents: write`。推送标签会直接发布，请先验证测试包。
- 当前版本首次发布可直接运行 `npm run version:check` 核对版本。后续迭代用 `npm run version:patch`、`npm run version:minor` 或 `npm run version:major` 同步更新前端、Tauri、Rust、锁文件和本地备用安装器。脚本只修改文件，请提交版本修改后再打标签。例如版本为 `0.1.0` 时，标签为 `v0.1.0`。

### 更新签名与首次发布

1. 正式签名公钥已固定在 `src-tauri/tauri.conf.json`。本机使用当前 Windows 账户的 `%USERPROFILE%\.tauri\mopai` 目录保存 `updater.key`、`updater.key.pub` 与 DPAPI 加密的 `password.dpapi`。请将私钥、对应密码和公钥安全备份到独立的加密存储；DPAPI 文件绑定本机账户，单独复制到另一台机器无法作为密码备份。切勿将密钥或密码提交、打印到日志或发到聊天中。丢失签名密钥将使已安装客户端无法信任后续更新。
2. 在可信的本机使用已授权管理仓库 Secrets 的 GitHub CLI，运行 `./scripts/configure-updater.ps1`，写入 `Ele-Cat/mopai` 的 Actions Secrets：`TAURI_SIGNING_PRIVATE_KEY`（加密私钥文件内容）和 `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`（对应密码）。脚本校验公钥，拒绝覆盖同名项。仅稳定版标签构建使用这两个值。缺失、签名错误或版本不符时停止发布；普通 CI 和手动测试包无需私钥。
3. 编写 `releases/<版本>.md` 作为客户端纯文本更新说明。`scripts/package-desktop.mjs collect` 收集各平台文件，`release` 对最终更新包签名并生成统一的 `latest.json`、`SHA256SUMS.txt` 和发布说明。`src-tauri/tests/release.rs` 独立核对八项 URL、版本及签名。发布后检查 [latest.json](https://github.com/Ele-Cat/mopai/releases/latest/download/latest.json)，保留旧版所需的 `windows-x86_64`，Linux 按 `-deb` 和 `-rpm` 分开选择。

`.app.tar.gz` 是 macOS 更新资源，`.sig` 是 Tauri 更新签名。首次安装请选择表中的安装包。下载后用 PowerShell `Get-FileHash <文件路径> -Algorithm SHA256`、macOS `shasum -a 256 <文件路径>` 或 Linux `sha256sum <文件路径>` 与发布的 `SHA256SUMS.txt` 核对。

## Windows 备用打包

`release/Mopai-<版本>-x64-Setup.exe` 为本机 NSIS 3.11 制作的简体中文安装程序，要求 Windows x64 已具备 WebView2 Runtime。安装至当前用户的程序目录，生成开始菜单和桌面快捷方式。

如果机器未配置 SDK，`package-windows.cmd` 可用 vswhere 启动 VS Developer Command Prompt，并读取 `src-tauri/target/sdk/c` 下的 SDK（Microsoft.Windows.SDK.CPP 与 Microsoft.Windows.SDK.CPP.x64 10.0.26100.7705，来自 NuGet）。若 Tauri 默认 NSIS 工具下载超时，可以在生成 release 可执行文件后直接用本机 `makensis.exe installer.nsi` 打包，输出至 `release/`。
