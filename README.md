<div align="center">

<img src="scripts/assets/workdaddy-app-icon.svg" alt="WorkDaddy Logo" width="88" height="88" />

# WorkDaddy-Revived

**保留 WorkDaddy 1.2.22 原版界面的 Windows 维护分支，专注 WorkBuddy 5.14.2+ 兼容性修复**

[![Release](https://img.shields.io/github/v/release/YaoZenO/WorkDaddy-Revived?label=release&color=blue)](https://github.com/YaoZenO/WorkDaddy-Revived/releases)
[![License](https://img.shields.io/badge/license-AGPL--3.0--or--later-9b59b6)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%20x64-0078D6)](#下载与安装)
[![WorkBuddy](https://img.shields.io/badge/WorkBuddy-5.14.2%2B%20Tested-brightgreen)](#workbuddy-5142-兼容说明)

</div>

> **项目来源**：本仓库源自原开源项目 `babygoton/WorkDaddy`（v1.2.22 原版界面），感谢原作者 **babygoton** 与 **WorkDaddy Contributors** 的开源贡献。原仓库停更后，部分社区二开分支已对界面做了较大重构；本分支旨在**保留经典原版 1.2.22 UI**，并持续跟进新版 WorkBuddy 的启动与调试端口兼容性问题。

---

## 目录

- [项目简介](#项目简介)
- [界面预览](#界面预览)
- [核心功能](#核心功能)
- [WorkBuddy 5.14.2+ 兼容说明](#workbuddy-5142-兼容说明)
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

---

## 界面预览

以下为基于本仓库 `1.2.22` 原版源码 + 脱敏示例数据生成的真实面板截图：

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
| **多账号管理** | 自动备份已登录账号凭证、多账号列表展示、一键无感切号与主账号管理 |
| **会话同步与迁移** | 跨账号会话同步、置顶状态同步、会话分支（Fork）与本地备份恢复 |
| **额度与统计** | 账号积分与 Token 用量统计、分段消耗记录与缓存分析 |
| **自动化任务** | 每日签到、保持活跃、弹窗清理等内置自动化脚本与任务编排 |
| **主题与外观** | 内置星云（Nebula）等主题与多套高清壁纸轮换、自定义界面样式 |
| **模型与增强** | 第三方模型配置管理、角色设定（Persona）、防休眠模式与快捷工具 |

---

## WorkBuddy 5.14.2+ 兼容说明

WorkBuddy 升级至 `5.14.2` 后引入了两项机制变化，导致原版 `WorkDaddy 1.2.22` 启动时弹出**「等待 WorkBuddy 调试端口超时（错误码 3）」**：

1. `versions/<ver>/resources/app.asar` 中的 `main/index.js` 新增了 `stripBlockedDebugLaunchArgs`，会在启动阶段移除 `--remote-debugging-port` 参数。
2. 安装目录改为版本化布局，根目录 `WorkBuddy.exe` 变为 stub 启动器，同时 `WorkBuddy-app.exe` 启用了 Electron ASAR 头部 SHA-256 完整性校验。

**本分支的修复机制（`scripts/workbuddy-versioned-patch.js`）**：

- 启动与重启 WorkBuddy 时，自动读取根目录 `activation.record`（或扫描 `versions/`）定位当前激活版本的 `WorkBuddy-app.exe` 并直接拉起。
- 首次检测到 `stripBlockedDebugLaunchArgs` 拦截逻辑时，自动将原始 `app.asar` 与 `WorkBuddy-app.exe` 备份至 `%APPDATA%\WorkDaddy\cdp-patch-backups\<版本号>\`，随后执行等长原位兼容适配并同步更新 ASAR header 与可执行文件中的 SHA-256 校验哈希。
- 若 WorkBuddy 后续升级到新小版本，再次通过 WorkDaddy 启动时会自动识别新版本目录并完成适配。

---

## 下载与安装

前往 [**Releases 页面**](https://github.com/YaoZenO/WorkDaddy-Revived/releases) 下载最新发行版，提供两种形态供按需选择：

| 发行形态 | 文件名 | 适用场景 |
|---|---|---|
| **标准安装包（推荐）** | `WorkDaddy-Setup-1.2.22.exe` | 首次安装或常规使用，自动创建桌面快捷方式与卸载入口 |
| **绿色便携版** | `WorkDaddy-Portable-1.2.22.zip` | 免安装，解压到任意目录后直接运行，方便备份与多机拷贝 |

### 方式一：使用 EXE 安装包

1. 从 [Releases](https://github.com/YaoZenO/WorkDaddy-Revived/releases) 下载 `WorkDaddy-Setup-1.2.22.exe`。
2. 完全退出正在运行的 WorkBuddy 与旧版 WorkDaddy。
3. 双击运行安装程序，按向导完成安装（程序会自动探测本机 WorkBuddy 路径）。
4. 安装完成后，双击桌面上的 **WorkDaddy** 快捷方式启动即可。

### 方式二：使用 ZIP 便携包

1. 从 [Releases](https://github.com/YaoZenO/WorkDaddy-Revived/releases) 下载 `WorkDaddy-Portable-1.2.22.zip` 并解压到不含中文特殊字符的目录。
2. 双击 `Start-WorkDaddy.cmd` 或 `WorkDaddyLauncher.exe` 启动。
3. 需要完全关闭后台守护进程时，双击 `Stop-WorkDaddy.cmd`。

### 方式三：覆盖已有 WorkDaddy 1.2.22

若你本机已安装原版 `WorkDaddy 1.2.22`，只需完全退出程序后，将本仓库的以下 3 个文件复制到安装目录的 `scripts/` 下覆盖同名文件即可：

- `scripts/workbuddy-versioned-patch.js`
- `scripts/win-launcher.js`
- `scripts/daemon.js`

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

---

## 目录结构与本地构建

```text
WorkDaddy-Revived/
├── LICENSE                                  # GNU AGPL v3.0 完整协议文本
├── README.md                                # 项目文档
└── scripts/
    ├── daemon.js                            # 后台守护进程（CDP 连接、账号同步、本地 API）
    ├── inject.js                            # WorkBuddy 渲染层面板注入脚本
    ├── win-launcher.js                      # Windows 启动入口与进程生命周期管理
    ├── workbuddy-versioned-patch.js         # WorkBuddy 5.14.2+ 版本化目录与 CDP 兼容模块
    ├── watchdog.js                          # 守护进程看门狗
    ├── assets/                              # 应用图标与资源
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
   powershell -ExecutionPolicy Bypass -File scripts\build-win-installer.ps1 -Profile workbuddy-cn -Version 1.2.22
   ```

---

## 开源协议与致谢

本项目以 **GNU Affero General Public License v3.0 or later（AGPL-3.0-or-later）** 授权，详见 [`LICENSE`](LICENSE)。

本项目源自 `babygoton/WorkDaddy`，诚挚感谢原作者 **babygoton** 与 **WorkDaddy Contributors** 的开源贡献。依据 AGPL-3.0 协议，若你分发本软件（含通过网络提供服务），须一并提供完整源代码、沿用 AGPL-3.0-or-later 协议并保留原作者的版权声明。

> **免责声明**：本项目仅用于个人本地学习、兼容性研究与经典版本备份，不包含任何 WorkBuddy 官方程序或个人账号数据。使用本工具所产生的相关风险由使用者自行承担。
