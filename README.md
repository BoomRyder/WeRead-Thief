# WeRead-Thief

**Windows 桌面阅读壳，把微信读书做成可沉浸、可透明的阅读窗口**

[![license](https://img.shields.io/badge/license-MIT-green)](./LICENSE)
[![platform](https://img.shields.io/badge/platform-Windows-blue)](#-快速开始)
[![electron](https://img.shields.io/badge/Electron-33-47848F)](https://www.electronjs.org/)
[![version](https://img.shields.io/badge/version-1.0.0-lightgrey)](./package.json)

[✨ 核心特性](#-核心特性) • [🚀 快速开始](#-快速开始) • [📸 界面预览](#-界面预览) • [⌨️ 快捷键](#-快捷键) • [⚙️ 配置与数据](#-配置与数据) • [🔧 开发与构建](#-开发与构建) • [📜 使用声明](#-使用声明)

---

本项目根据 [dick182/weread-transparent](https://github.com/dick182/weread-transparent) 二次开发，原作者 **MΛØ**。

WeRead-Thief 用 Electron 打开 [https://weread.qq.com/](https://weread.qq.com/)，做成无边框桌面窗口。普通模式保留站点原界面；进入书籍正文后可切到沉浸模式，抹掉背景和工具栏，只留正文与插图。透明度、配色、无图和快捷键都在本地设置里改。

## ✨ 核心特性

- 🪟 **常驻顶栏** — 顶部固定显示 `WeRead-Thief`，拖动顶栏即可移动窗口；右侧提供最小化、最大化、关闭
- 📖 **沉浸阅读** — 打开书籍正文后可隐藏站点顶栏、右侧工具栏和翻页条，正文与插图留在窗口里
- 🌫️ **透明度与配色** — 沉浸模式下可调 0–100 透明度，配色可选跟随站点、白底黑字、黑底白字
- 🖼️ **无图模式** — 只隐藏书籍封面和正文插图，按钮、头像等界面图标不受影响
- ⌨️ **可改快捷键** — 翻页、老板键、无图、书签均可改键；老板键可隐藏或唤回窗口
- 🖱️ **右键菜单** — 阅读窗口右键即可显示/隐藏、打开设置、切换沉浸、切换无图、添加或移除书签
- 🧰 **独立设置窗口** — 阅读、快捷键、关于三页；托盘右键也能打开同一套菜单
- 🔒 **本地数据** — 登录态留在本机，配置写在程序旁边的 `WeReadThief` 目录

## 🚀 快速开始

需要 Windows。安装版直接运行安装包；开发期需要 Node.js 和 npm：

```bash
npm install
npm start
```

Windows 上如果当前 shell 带着 `ELECTRON_RUN_AS_NODE=1`，Electron 会退化成纯 Node 并直接退出。先清掉这个环境变量再启动。

启动后按微信读书网页流程登录。阅读窗口右键或托盘右键打开「设置」，即可调整沉浸、透明度和快捷键。

## 📸 界面预览

### 1. 打开阅读窗口

启动后进入微信读书首页。顶栏左侧是应用图标和标题，右侧是窗口按钮。

![首页：常驻顶栏与微信读书首页](./docs/screenshots/home.png)

### 2. 普通阅读

打开书籍后，站点原来的目录、工具栏和翻页条都还在。顶栏继续留在窗口顶部。

![普通阅读：保留微信读书原界面](./docs/screenshots/reader-normal.png)

### 3. 沉浸阅读

在书籍正文里右键选择「切换沉浸」，或在设置里打开「打开书籍正文时进入沉浸」。沉浸后只留正文，顶栏透明度跟随当前透明度。

![沉浸阅读：正文浮在透明窗口上](./docs/screenshots/reader-immersive.png)

沉浸模式下用快捷键翻页。左右边缘点击和滚轮不会翻页。

### 4. 右键菜单

普通模式和沉浸模式都可以在阅读窗口右键，菜单与托盘菜单一致，并多一项「添加/移除书签」。

![阅读窗口右键菜单](./docs/screenshots/reader-menu.png)

### 5. 设置

设置窗口分阅读、快捷键、关于三页。托盘右键或阅读窗口右键都可以打开。

![设置：阅读选项](./docs/screenshots/settings-reader.png)

![设置：快捷键](./docs/screenshots/settings-shortcuts.png)

![设置：关于与配置目录](./docs/screenshots/settings-about.png)

## ⌨️ 快捷键

出厂默认如下。每一项都可以在设置里改键位；老板键、无图、书签还可以改成全局、应用内或关闭。翻页只能设为应用内。

| 动作 | 默认键 | 默认范围 |
| --- | --- | --- |
| 下一页 | `Down`、`Right` | 应用内 |
| 上一页 | `Up`、`Left` | 应用内 |
| 老板键 | `Alt+Z` | 全局 |
| 无图 | `Alt+X` | 应用内 |
| 添加/移除书签 | `Alt+B` | 应用内 |

书签也可以从阅读窗口右键菜单切换。加/减成功后，窗口底部会提示「书签添加成功」或「书签移除成功」。

托盘左键切换窗口显示/隐藏；右键打开菜单。老板键失效时，托盘是兜底入口。

## ⚙️ 配置与数据

- 用户配置：开发期写在项目根目录的 `WeReadThief\config.json`；打包后写在 exe 同级的 `WeReadThief\config.json`
- 登录态：`%APPDATA%\WeReadThief`
- 设置窗口「关于」页可以打开当前配置目录

配置里主要是窗口位置大小、是否默认沉浸、无图、透明度、配色和快捷键。改完立即生效。

## 🔧 开发与构建

### 环境要求

- Windows
- Node.js 与 npm
- 依赖安装后使用仓库里的 Electron 33

### 常用脚本

```bash
npm install    # 安装依赖
npm start      # 启动阅读窗口
npm run pack   # 生成 dist/win-unpacked
npm run installer  # 生成 dist/WeRead-Thief-1.0.0-Setup.exe
```

安装包默认装到 `%LOCALAPPDATA%\Programs\WeRead-Thief`，不需要管理员权限。

### 目录

```
src/main/                 主进程：窗口、会话、托盘、快捷键、配置
src/preload/              阅读窗口与设置窗口的隔离世界
src/renderer/settings/    设置页
src/inject/               页面主世界：主题、canvas 改色、翻页、书签
src/styles/               注入样式
src/shared/               主进程共用的纯逻辑
assets/                   运行时图标
docs/screenshots/         README 截图
installer/                Inno Setup 安装脚本
```

阅读窗口保持 `contextIsolation: true`、`nodeIntegration: false`。翻页、canvas 改色和主题同步放在 `src/inject/`，由主进程注入页面主世界。

## 📜 使用声明

### 账号与内容

本项目只把微信读书公开网页包装成桌面窗口。书籍内容、账号和站点服务归微信读书所有，请遵守其服务条款。登录态和配置都留在本机，不要把 `WeReadThief` 目录或 `%APPDATA%\WeReadThief` 上传到公开仓库。

### 无担保

本项目按「现状」提供，不保证可用性、稳定性或特定用途适用性。微信读书及相关商标归各自权利人所有。完整许可条款见 [LICENSE](./LICENSE)。

## 📄 许可

本项目采用 [MIT](./LICENSE) 许可。使用、修改和分发时须保留版权与许可声明。
