# 更新日志（Changelog）

本文件记录 **WorkDaddy-Revived**（基于 `babygoton/WorkDaddy` 1.2.22 原版 UI）的逐版本变更、兼容性修复与发布记录。

---

## [v1.2.25] - 2027-01-01

### 功能新增与界面优化
- **新增「免费模型限制」实时查询与置顶展示**：
  - 在 `scripts/daemon.js` 中接入 WorkBuddy 5.14.2+ 官方模型目录接口（`GET /v2/enterprises/personal/models`）与免费额度进度接口（`POST /v2/chat/rate-limit/progress`），自动为面板中全部有效账号拉取免费模型的耗尽状态、精确恢复时间戳及对应付费模型的积分倍率，并合并至 `GET /api/accounts` 与 `POST /api/credits` 返回数据。
  - 在 `scripts/inject.js` 中升级模型限制总览弹窗与单账号状态标签：当账号存在免费额度耗尽的模型时，弹窗置顶展示「免费模型限制」区块并注明预计恢复时间与倒计时。
- **新增付费继续使用说明与倍率标注**：
  - 当受限免费模型存在对应的付费版本且允许授权继续使用时，在弹窗条目下方自动补充说明并标明积分倍率（例如：`可付费继续使用（0.03x）` 或 `已开启付费继续使用（0.03x）`）。
- **优化模型限制弹窗排版**：
  - 将原先单行四列 Grid 改为分层 Flex 卡片布局（模型名与类型标签左右对齐、恢复时间独立成行、付费倍率说明虚线分隔展示），避免长模型名与状态文案重叠粘连。

---

## [v1.2.24] - 2026-12-31

### 更新机制修复
- **切换内置自动更新源至 `YaoZenO/WorkDaddy-Revived`**：
  - 将 `scripts/daemon.js` 中的默认 `UPDATE_REPO` 由已失效的旧仓库切换为 `YaoZenO/WorkDaddy-Revived`，移除失效的 Gitee 更新源，并同步更新「关于」页中的 GitHub 仓库与 Issues 链接。
  - 将版本号递增至 `1.2.24`（高于旧版缓存的 `1.2.23`），此后在本仓库发布标准 `v<x.y.z>` Release 与 `WorkDaddy-Setup-<x.y.z>.exe` 后，客户端「关于」页可自动检测并一键下载校验更新。

---

## [v1.2.22-revived.1] - 2026-12-31

### 兼容性修复
- **修复 WorkBuddy 5.14.2+ 启动报「等待 WorkBuddy 调试端口超时（错误码 3）」**：
  - WorkBuddy 自 `5.14.2` 起切换为版本化安装目录（根目录 `WorkBuddy.exe` 为 stub 启动器，实际主程序位于 `versions/<ver>/WorkBuddy-app.exe`），并在 `resources/app.asar` 的 `main/index.js` 中新增了 `stripBlockedDebugLaunchArgs`，在启动时移除了 `--remote-debugging-port` 参数；同时 `WorkBuddy-app.exe` 启用了 Electron ASAR 头部 SHA-256 完整性校验。
  - 新增 `scripts/workbuddy-versioned-patch.js`：
    - 启动前自动读取 WorkBuddy 根目录的 `activation.record`（或扫描 `versions/` 目录）定位当前激活版本的 `WorkBuddy-app.exe` 并直接拉起。
    - 按表达式模式检测 `stripBlockedDebugLaunchArgs` 拦截逻辑；首次适配前自动备份原始 `app.asar` 与 `WorkBuddy-app.exe` 至 `%APPDATA%\WorkDaddy\cdp-patch-backups\<版本号>\`，随后执行等长原位兼容处理并同步更新 ASAR header 与可执行文件中的 SHA-256 校验哈希。
    - 当 WorkBuddy 后续升级至新小版本时，再次通过 WorkDaddy 启动将自动识别新版本并完成适配。
  - 更新 `scripts/win-launcher.js` 与 `scripts/daemon.js`：在 Windows 冷启动与后台重启分支接入 `resolveAndPatchWorkBuddyBinary`。

### 发行与文档
- 基于原版 `WorkDaddy 1.2.22` 源码整理独立维护仓库，补齐完整 GNU AGPL v3.0 `LICENSE`、`.gitignore` 与 `scripts/package.json`。
- 发布 Windows 双形态发行包：`WorkDaddy-Setup-1.2.22.exe`（标准安装包）与 `WorkDaddy-Portable-1.2.22.zip`（绿色便携包）。
- 补充原版 `1.2.22` 脱敏界面预览截图与使用文档。
