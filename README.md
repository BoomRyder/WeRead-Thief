# WeRead-Thief

**Windows 桌面阅读壳，把微信读书做成可沉浸、可透明的阅读窗口**

[![license](https://img.shields.io/badge/license-MIT-green)](./LICENSE)
[![platform](https://img.shields.io/badge/platform-Windows-blue)](#-快速开始)
[![electron](https://img.shields.io/badge/Electron-33-47848F)](https://www.electronjs.org/)
[![version](https://img.shields.io/badge/version-2.0.0-lightgrey)](./package.json)

[✨ 核心特性](#-核心特性) • [🚀 快速开始](#-快速开始) • [⌨️ 快捷键](#-快捷键) • [⚙️ 配置与数据](#-配置与数据) • [🔧 开发与构建](#-开发与构建) • [📜 使用声明](#-使用声明)

---

WeRead-Thief 用 Electron 打开 [https://weread.qq.com/](https://weread.qq.com/)。正常模式保留站点原界面；切到沉浸模式后，取出当前页的正文，在一个独立的无边框窗口里重新排版。字号、行间距、边距、配色、透明度和快捷键都在本地设置里改。

## ✨ 核心特性

- 🪟 **正常阅读** — 使用系统标题栏，页面保持微信读书官方原样，右键菜单也交回微信读书
- 📖 **沉浸阅读** — 取出当前页全部文字重新排版，去掉空行，段落之间用两个空格连接
- 🔄 **进度同步** — 沉浸模式翻页与微信读书一一对应，退出后停在同一页
- 🧭 **全局阅读模式** — 选中沉浸模式后，打开书籍会自动进入沉浸窗口
- 🖱️ **自由摆放** — 沉浸窗口没有标题栏且始终置顶，按住鼠标左键拖动，拖动边缘改大小；文字放不下时从底部向下扩展
- 🌫️ **显示调节** — 可调原始字号、显示字号、行间距、左右边距、上下边距、白底黑字或黑底白字，以及 0–100 透明度
- ⌨️ **可改快捷键** — 翻页、老板键、切换沉浸均可改键；老板键会同时隐藏窗口和托盘图标
- 🧰 **独立设置窗口** — 显示、快捷键、关于三页；显示页可实时预览沉浸文字效果
- 🔒 **本地数据** — 登录态留在本机，配置写在程序旁边的 `WeReadThief` 目录

## 🚀 快速开始

需要 Windows。安装版直接运行安装包；开发期需要 Node.js 和 npm：

```bash
npm install
npm start
```

Windows 上如果当前 shell 带着 `ELECTRON_RUN_AS_NODE=1`，Electron 会退化成纯 Node 并直接退出。先清掉这个环境变量再启动。

启动后按微信读书网页流程登录。托盘右键打开「设置」，即可调整显示效果和快捷键。打开书籍后按 `Alt+U` 进入沉浸模式，再按一次回到正常模式。

## ⌨️ 快捷键

出厂默认如下。每一项都可以在设置里改键位，所有快捷键都是全局生效。

| 动作 | 默认键 | 范围 |
| --- | --- | --- |
| 下一页 | `Ctrl+Down` | 全局 |
| 上一页 | `Ctrl+Up` | 全局 |
| 老板键 | `Alt+Z` | 全局 |
| 切换沉浸 | `Alt+U` | 全局 |

老板键隐藏窗口时会一并隐藏托盘图标，再按一次一起恢复。

托盘左键切换窗口显示/隐藏；右键打开菜单，包含设置、切换沉浸模式 / 切换正常模式、回到主页和退出。

## ⚙️ 配置与数据

- 用户配置：开发期写在项目根目录的 `WeReadThief\config.json`；打包后写在 exe 同级的 `WeReadThief\config.json`
- 登录态：`%APPDATA%\WeReadThief`

配置里主要是阅读模式、显示参数、沉浸窗口位置大小和快捷键。在设置里修改后点击「保存」才会生效。

## 🔧 开发与构建

### 环境要求

- Windows
- Node.js 与 npm
- 依赖安装后使用仓库里的 Electron 33

### 常用脚本

```bash
npm install    # 安装依赖
npm start      # 启动阅读窗口
npm test       # 运行单元测试
npm run pack   # 生成 dist/win-unpacked
npm run installer  # 生成 dist/WeRead-Thief-2.0.0-Setup.exe
```

安装包默认装到 `%LOCALAPPDATA%\Programs\WeRead-Thief`，不需要管理员权限。

### 目录

```
src/main/                 主进程：窗口、会话、托盘、快捷键、配置
src/preload/              阅读窗口、设置窗口与托盘菜单的隔离世界
src/renderer/settings/    设置页
src/renderer/immersive/   沉浸窗口页面
src/renderer/tray-menu/   托盘右键菜单
src/modes/normal/         正常模式：窗口、翻页、原始字号同步
src/modes/immersive/      沉浸模式：取字、排版、窗口
src/shared/               主进程共用的纯逻辑
assets/                   运行时图标
test/                     单元测试
installer/                Inno Setup 安装脚本
```

阅读窗口保持 `contextIsolation: true`、`nodeIntegration: false`，不向微信读书页面暴露 IPC。翻页、原始字号同步和正文取字由主进程在页面主世界执行。

## 📜 使用声明

### 账号与内容

本项目只把微信读书公开网页包装成桌面窗口。书籍内容、账号和站点服务归微信读书所有，请遵守其服务条款。登录态和配置都留在本机，不要把 `WeReadThief` 目录或 `%APPDATA%\WeReadThief` 上传到公开仓库。

### 无担保

本项目按「现状」提供，不保证可用性、稳定性或特定用途适用性。微信读书及相关商标归各自权利人所有。完整许可条款见 [LICENSE](./LICENSE)。

## 📄 许可

本项目采用 [MIT](./LICENSE) 许可。使用、修改和分发时须保留版权与许可声明。
