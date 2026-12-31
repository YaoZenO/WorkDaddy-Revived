# WorkDaddy-Revived (1.2.22 原版 UI 维护分支)

本仓库基于 `WorkDaddy 1.2.22` 原版界面与完整源码整理，并新增对 **WorkBuddy 5.14.2+** 版本化目录与调试端口拦截的兼容修复，方便仍习惯原版 `1.2.22` 界面的用户继续使用与自行维护。

## 版权与开源协议

本项目以 **GNU Affero General Public License v3.0 or later（AGPL-3.0-or-later）** 授权，完整协议文本见根目录 [LICENSE](./LICENSE)。

本项目源自 `babygoton/WorkDaddy`，感谢原作者 **babygoton** 与 **WorkDaddy Contributors** 的开源贡献。依据 AGPL-3.0 协议，若你分发本软件（含通过网络提供服务），须一并提供完整源代码、沿用 AGPL-3.0-or-later 协议并保留原作者的版权声明。

## 相对原版 1.2.22 的修改记录

- **2026-12-31**：修复 WorkBuddy 升级至 `5.14.2` 后启动报错“等待 WorkBuddy 调试端口超时（错误码 3）”的问题：
  - 新增 `scripts/workbuddy-versioned-patch.js`：
    - 自动读取 WorkBuddy 根目录的 `activation.record`（或扫描 `versions/` 目录），定位当前激活版本的 `WorkBuddy-app.exe` 并直接拉起，兼容新版根目录 `WorkBuddy.exe` stub 启动器。
    - 按表达式模式检测 `resources/app.asar` 中 `main/index.js` 的 `stripBlockedDebugLaunchArgs` 调用，自动备份原文件后执行等长原位兼容处理，并同步更新 ASAR header 与 `WorkBuddy-app.exe` 中的 SHA256 校验哈希。
  - 更新 `scripts/win-launcher.js` 与 `scripts/daemon.js`：在 Windows 启动及重启 WorkBuddy 分支接入 `resolveAndPatchWorkBuddyBinary`。

## 使用方式

### 方式一：覆盖已安装的 WorkDaddy 1.2.22（推荐，最快）

如果你本机已经安装过原版 `WorkDaddy 1.2.22`：

1. 完全退出正在运行的 WorkBuddy 与 WorkDaddy。
2. 将本仓库 `scripts/` 中的以下三个文件复制到你的 WorkDaddy 安装目录的 `scripts/` 文件夹下（覆盖同名文件，建议先自行备份）：
   - `scripts/workbuddy-versioned-patch.js`
   - `scripts/win-launcher.js`
   - `scripts/daemon.js`
3. 双击 `WorkDaddyLauncher.exe` 正常启动即可。首次启动时会自动备份 WorkBuddy 原文件到 `%APPDATA%\WorkDaddy\cdp-patch-backups\<版本号>\` 并完成适配。

### 方式二：从源码安装依赖与构建

本仓库不包含大体积的内置 Node.js 运行时（`scripts/runtime/`）和已编译二进制文件。如需完整重新构建 Windows 版本：

1. 在 `scripts/` 目录下安装 Node 依赖（仅依赖 `ws`）：
   ```powershell
   cd scripts
   npm install
   ```
2. 使用 Go 构建原生启动器（源码位于 `scripts/windows-native/main.go`）：
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\build-windows-native.ps1
   ```
3. 如需打包安装程序，可参考 `scripts/build-win-installer.ps1` 与 `scripts/win/workdaddy.iss`（需准备 Inno Setup 与内置 Node.js 运行时）。

## 免责声明

本仓库仅用于本地个人学习、兼容性研究与版本备份，不包含任何 WorkBuddy 官方程序文件或个人账号数据。使用前请知悉：兼容修复会在本地对 WorkBuddy 当前版本的 `app.asar` 与 `WorkBuddy-app.exe` 进行原位修改并自动留存备份；如需还原，直接将备份目录中的原始文件覆盖回 WorkBuddy 版本目录即可。
