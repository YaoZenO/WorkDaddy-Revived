<div align="center">

<img src="scripts/assets/workdaddy-app-icon.svg" alt="WorkDaddy Logo" width="88" height="88" />

# WorkDaddy-Revived

**保留 WorkDaddy 1.2.22 原版界面的 Windows 维护分支，持续跟进新版 WorkBuddy 兼容性**

[![Release](https://img.shields.io/github/v/release/YaoZenO/WorkDaddy-Revived?label=release&color=blue)](https://github.com/YaoZenO/WorkDaddy-Revived/releases)
[![License](https://img.shields.io/badge/license-AGPL--3.0--or--later-9b59b6)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux%20%7C%20macOS-0078D6)](#下载与安装)
[![Changelog](https://img.shields.io/badge/docs-CHANGELOG-brightgreen)](CHANGELOG.md)

</div>

> **项目来源**：本仓库源自原开源项目 `babygoton/WorkDaddy`（v1.2.22 原版界面），感谢原作者 **babygoton** 与 **WorkDaddy Contributors** 的开源贡献。原仓库停更后，部分社区二开分支已对界面做了较大重构；本分支旨在**保留经典原版 1.2.22 UI**，并持续跟进新版 WorkBuddy 的启动与调试端口兼容性问题。

---

## 目录

- [项目简介](#项目简介)
- [界面预览](#界面预览)
- [核心功能](#核心功能)
- [下载与安装](#下载与安装)
- [使用方法](#使用方法)
- [配置与数据目录](#配置与数据目录)
- [故障排查](#故障排查)
- [目录结构与本地构建](#目录结构与本地构建)
- [开源协议与致谢](#开源协议与致谢)

---

## 项目简介

WorkBuddy 桌面客户端默认在同一台电脑上仅维护单个登录态。**WorkDaddy** 通过本地 Chrome DevTools Protocol（CDP）连接运行中的 WorkBuddy（Electron）窗口，在客户端侧边/浮窗提供统一的控制面板：

- 自动监听并按 `account.uid` 本地备份登录凭证，实现多账号一键切换；
- 支持按工作空间同步与迁移会话记录、自定义主题与壁纸、查看积分与额度统计；
- 提供定时签到、任务自动化与第三方模型配置管理等桌面增强能力。

> **前置条件**：本工具是 WorkBuddy 的本地增强插件，使用前需先在本机安装官方 **WorkBuddy** 桌面客户端（本仓库与发行包均不含 WorkBuddy 本体）。
>
> **版本记录**：各版本兼容性修复与改动详情请查看 [更新日志（CHANGELOG.md）](CHANGELOG.md)。

---

## 界面预览

以下为基于本仓库 `v1.2.26` 源码 + 脱敏示例数据生成的真实面板截图：

**多账号管理**（自动备份凭证、一键切换、到期提醒）：

<div align="center">
  <img src="docs/images/panel-accounts.png" alt="账号管理面板" width="760" />
</div>

**主题外观与自动化任务**：

| 主题与外观 | 自动化任务 |
|---|---|
| ![主题面板](docs/images/panel-theme.png) | ![自动化面板](docs/images/panel-automations.png) |

---

## 核心功能

保留 `WorkDaddy 1.2.22` 原版全部核心能力：

| 模块 | 主要功能 |
|---|---|
| **多账号管理** | 自动备份已登录账号凭证、多账号列表展示（含独立账号头像）、一键无感切号与主账号管理 |
| **会话同步与迁移** | 跨账号会话同步、置顶状态同步、会话分支（Fork）与本地备份恢复 |
| **额度与统计** | 账号积分与 Token 用量统计、分段消耗记录、**免费模型额度限制置顶提示（含恢复时间与付费继续使用倍率如 `0.03x`）** |
| **自动化任务** | 每日签到、保持活跃、弹窗清理等内置自动化脚本、任务编排与公开任务发现（示例仓库：`YaoZenO/workdaddy-official-plugin`） |
| **主题与外观** | 跟随系统 / 浅色 / 深色 / 护眼绿 / 赛博紫 / 毛玻璃外观切换、**分账号自定义头像 / 账号原头像读取 / 9 款内置 AI 头像**、悬浮机器人样式、自动贴边及毛玻璃壁纸设置 |
| **模型与增强** | 第三方模型配置管理、角色设定（Persona）、防休眠模式与快捷工具 |

---

## 下载与安装

前往 [**Releases 页面**](https://github.com/YaoZenO/WorkDaddy-Revived/releases) 下载最新发行版，提供两种形态供按需选择：

| 发行形态 | 文件名 | 适用场景 |
|---|---|---|
| **标准安装包（推荐）** | `WorkDaddy-Setup-<版本>.exe` | Windows 首次安装或常规使用，自动创建桌面快捷方式与卸载入口 |
| **绿色便携版** | `WorkDaddy-Portable-<版本>.zip` | Windows 免安装，解压到任意目录后直接运行，方便备份与多机拷贝 |
| **Linux 安装包（云端构建）** | `WorkDaddy_<版本>_amd64.deb` / `arm64.deb` | Ubuntu/Debian 安装包（由 GitHub Actions 基于同源脚本自动构建） |
| **macOS 安装包（云端构建）** | `WorkDaddy-<版本>-arm64.dmg` | Apple Silicon macOS 安装镜像（由 GitHub Actions 基于同源脚本自动构建） |

> **跨平台兼容性说明**：目前 WorkBuddy `5.14.2+` 的启动参数兼容适配（`workbuddy-versioned-patch.js`）仅在 **Windows** 环境下实测验证；Linux（及未来可能补充的 macOS）云端构建包与 Windows 共享同一套前端与核心逻辑，但作者本地暂无 Linux / macOS 真机环境进行端到端实测。如你在非 Windows 平台遇到无法启动、端口连接异常或兼容性问题，欢迎直接提交 [Issue](https://github.com/YaoZenO/WorkDaddy-Revived/issues) 或 [Pull Request](https://github.com/YaoZenO/WorkDaddy-Revived/pulls) 反馈与协作修复。

### 方式一：使用 EXE 安装包

1. 从 [Releases](https://github.com/YaoZenO/WorkDaddy-Revived/releases) 下载最新的 `WorkDaddy-Setup-<版本>.exe`。
2. 完全退出正在运行的 WorkBuddy 与旧版 WorkDaddy。
3. 双击运行安装程序，按向导完成安装（程序会自动探测本机 WorkBuddy 路径）。
4. 安装完成后，双击桌面上的 **WorkDaddy** 快捷方式启动即可。

### 方式二：使用 ZIP 便携包

1. 从 [Releases](https://github.com/YaoZenO/WorkDaddy-Revived/releases) 下载最新的 `WorkDaddy-Portable-<版本>.zip` 并解压到不含中文特殊字符的目录。
2. 双击 `Start-WorkDaddy.cmd` 或 `WorkDaddyLauncher.exe` 启动。
3. 需要完全关闭后台守护进程时，双击 `Stop-WorkDaddy.cmd`。

### 方式三：覆盖已有 WorkDaddy 1.2.22

若你本机已安装原版 `WorkDaddy 1.2.22`，只需完全退出程序后，将本仓库的以下文件与目录复制到安装目录的 `scripts/` 下覆盖即可：

- `scripts/workbuddy-versioned-patch.js`
- `scripts/win-launcher.js`
- `scripts/client-temp.js`
- `scripts/lib.js`
- `scripts/avatar-store.js`
- `scripts/sentry-report.js`
- `scripts/usage-report.js`
- `scripts/automation-likes.js`
- `scripts/daemon.js`
- `scripts/inject.js`
- `scripts/assets/avatars/`（内置 9 款 AI 预设头像与清单）

---

## 使用方法

1. 始终通过 **WorkDaddy** 桌面快捷方式（或便携版 `Start-WorkDaddy.cmd`）启动 WorkBuddy，以便自动开启本地调试端口并完成面板注入。
2. WorkBuddy 打开后，点击窗口中的 WorkDaddy 入口即可唤出控制面板。
3. 首次登录任意 WorkBuddy 账号后，WorkDaddy 会自动将该账号凭据备份至本地数据目录；后续可在面板中一键切换不同账号。

---

## 配置与数据目录

### 本地数据目录

Windows 默认数据目录为 `%APPDATA%\WorkDaddy`，主要包含：

| 文件 / 目录 | 说明 |
|---|---|
| `accounts/` | 本地加密/备份的账号凭据文件（**个人隐私，请勿分享给他人**） |
| `avatar-cache/` | 各账号原头像 96×96 本地缩略图缓存（避免远端预签名链接过期后裂图） |
| `cdp-patch-backups/` | 兼容适配前自动留存的 WorkBuddy 原始 `app.asar` 与 `WorkBuddy-app.exe` 备份 |
| `native-launcher.log` / `launcher.log` | 启动器与端口探测日志 |
| `daemon.log` | 后台守护进程、CDP 连接与组件注入日志 |
| `workbuddy-target.json` | 本机 WorkBuddy 目标路径与端口配置 |

### 常用环境变量

| 环境变量 | 说明 |
|---|---|
| `WBSWITCH_WORKBUDDY_BIN` | 手动指定 WorkBuddy 可执行文件路径 |
| `WBSWITCH_DATA_DIR` | 自定义 WorkDaddy 数据与备份存储目录 |
| `WBSWITCH_PORT` | 指定本地后台 UI 服务端口（默认 `47832`） |
| `WBSWITCH_CDP_PORT` | 指定与 WorkBuddy 通信的本地调试端口（默认优先 `9222`） |

---

## 故障排查

| 现象 | 排查与解决方法 |
|---|---|
| 提示「等待 WorkBuddy 调试端口超时（错误码 3）」 | 确认已完全退出旧版 WorkBuddy 进程（含系统托盘图标），再从 WorkDaddy 重新启动；查看 `%APPDATA%\WorkDaddy\native-launcher.log` 末尾日志定位具体原因 |
| 升级 WorkBuddy 后启动异常或想还原官方原文件 | 关闭 WorkBuddy，将 `%APPDATA%\WorkDaddy\cdp-patch-backups\<版本号>\` 下的 `app.asar` 与 `WorkBuddy-app.exe` 覆盖回 WorkBuddy 对应版本目录即可完全恢复 |
| 面板未自动出现 | 检查 `%APPDATA%\WorkDaddy\daemon.log` 中是否有 `inject.js 已执行` 或端口占用记录；确认 WorkBuddy 是通过 WorkDaddy 启动而非直接点击官方图标启动 |
| 切换账号后未触发新版重启逻辑 | 若后台常驻 daemon 进程是在覆盖更新前启动的，运行 `Stop-WorkDaddy.cmd` 或重启一次电脑即可加载最新 `daemon.js` |
| 启动时触发临时文件清理导致短暂等待 | `v1.2.28` 起清理期间会弹出 Windows 系统通知提示进度并采用原生 `tasklist` 快速校验；等待通知结束后窗口会自动拉起，无需重复双击 |

---

## 目录结构与本地构建

```text
WorkDaddy-Revived/
├── CHANGELOG.md                             # 逐版本更新与兼容性修复记录
├── LICENSE                                  # GNU AGPL v3.0 完整协议文本
├── README.md                                # 项目文档
├── docs/images/                             # 界面预览截图
└── scripts/
    ├── daemon.js                            # 后台守护进程（CDP 连接、账号同步、本地 API）
    ├── inject.js                            # WorkBuddy 渲染层面板注入脚本
    ├── avatar-store.js                      # 预设头像热加载、SSRF 防护抓取与本地缩略图缓存
    ├── win-launcher.js                      # Windows 启动入口与进程生命周期管理
    ├── workbuddy-versioned-patch.js         # WorkBuddy 版本化目录与 CDP 兼容模块
    ├── watchdog.js                          # 守护进程看门狗
    ├── assets/                              # 应用图标、内置 9 款 AI 预设头像与资源
    ├── builtin/                             # 内置主题、壁纸与自动化模板
    ├── win/workdaddy.iss                    # Inno Setup 安装包脚本
    ├── windows-native/main.go               # Windows 原生启动器 Go 源码
    ├── build-windows-native.ps1             # 编译 WorkDaddyLauncher.exe
    └── build-win-installer.ps1              # 打包 Setup.exe 与 Portable.zip
```

### 从源码本地构建（Windows）

1. 安装脚本依赖（仅依赖 `ws`）：
   ```powershell
   cd scripts
   npm install
   ```
2. 编译原生启动器（需 Go 1.24+）：
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\build-windows-native.ps1
   ```
3. 使用 Inno Setup 6 编译安装包与便携包：
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\build-win-installer.ps1 -Profile workbuddy-cn -Version 1.2.28
   ```

---

## 开源协议与致谢

本项目以 **GNU Affero General Public License v3.0 or later（AGPL-3.0-or-later）** 授权，详见 [`LICENSE`](LICENSE)。

本项目源自 `babygoton/WorkDaddy`，诚挚感谢原作者 **babygoton** 与 **WorkDaddy Contributors** 的开源贡献。依据 AGPL-3.0 协议，若你分发本软件（含通过网络提供服务），须一并提供完整源代码、沿用 AGPL-3.0-or-later 协议并保留原作者的版权声明。

> **免责声明**：本项目仅用于个人本地学习、兼容性研究与经典版本备份，不包含任何 WorkBuddy 官方程序或个人账号数据。使用本工具所产生的相关风险由使用者自行承担。
