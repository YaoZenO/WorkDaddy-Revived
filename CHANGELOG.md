# 更新日志（Changelog）

本文件记录 **WorkDaddy-Revived**（基于 `babygoton/WorkDaddy` 1.2.22 原版 UI）的逐版本变更、兼容性修复与发布记录。

---

## [v1.2.28] - 2027-01-01

### 启动性能与体验优化
- **优化启动前客户端临时文件清理性能与提示**：
  - 在 `scripts/win-launcher.js` 中新增基于 Windows 原生 `tasklist` 的快速 fail-closed 进程名检查（覆盖常规与版本化 `WorkBuddy-app.exe`），替代清理循环中反复拉起 PowerShell CIM 的高开销校验。
  - 在 `scripts/client-temp.js` 与 `scripts/win-launcher.js` 中新增 `onStart` 进度通知回调：当检测到需清理的过期临时文件时，立即弹出 Windows 系统提示并记录清理条目数、释放字节与耗时日志，避免长时间无提示静默阻塞导致重复点击启动器。

---

## [v1.2.27] - 2027-01-01

### 维护迁移与云端服务接入
- **全面去上游域名与地址迁移**：
  - 将 Windows 安装包元数据（`scripts/win/workdaddy.iss`）、Linux systemd 文档链接（`scripts/systemd-install-linux.sh`）与面板标题跳转地址（`scripts/inject.js`）全面迁移至 `YaoZenO/WorkDaddy-Revived`。
- **接入独立 Sentry 错误诊断**：
  - 在 `scripts/sentry-report.js` 中切换为专属 Sentry 项目（`yao-rk/workdaddy-revived`）DSN，完整支持异常堆栈与运行诊断收集。
- **接入自托管 Cloudflare Workers + D1 统计与收藏后端**：
  - 将匿名装机量/日活统计（`scripts/usage-report.js`）与公开自动化任务收藏/点赞（`scripts/automation-likes.js`、`scripts/daemon.js`）接入专属 Cloudflare Worker（`https://workdaddy-api.yaozeno.workers.dev`），彻底恢复云端计数与收藏能力。
- **完善三平台 GitHub Actions 自动发布**：
  - 集成 Windows（`Setup.exe` + `Portable.zip`）、Linux（`amd64/arm64 .deb`）与 macOS（`arm64 .dmg`）自动化构建与 Release 挂载流程。

---

## [v1.2.26] - 2027-01-01

### 功能新增与界面优化
- **支持每个账号独立自定义头像**：
  - 升级 `scripts/inject.js` 中的 `createAvatarLibrary` 为按账号 `uid` 独立绑定的 v2 存储模型（保留共享自定义上传库并兼容旧数据自动迁移），上传或选择头像时仅绑定至当前目标账号，不再覆盖其他账号。
  - 在「主题 → 头像」卡片右上角新增目标账号下拉选择器（支持切换任意已备份账号单独配置头像，直接进入主题页时自动拉取账号列表）。
  - 在账号切换列表的每张账号卡片（`.wbs-card`）左侧展示该账号对应的圆形头像（`.wbs-ava`），并与隐私脱敏开关联动。
- **支持读取并恢复账号原本头像**：
  - 在 `scripts/lib.js` 与 `scripts/daemon.js` 中补齐账号 `avatarUrl` 提取与接口透出；新增独立模块 `scripts/avatar-store.js` 提供 SSRF 防护的远端头像抓取与本地 96×96 缩略图原子缓存，避免 COS 预签名链接过期后预览裂图。
  - 新增「账号原头像」（`account-original`）选项，选中后恢复 WorkBuddy 左下角原生头像渲染。
- **新增 9 款内置 AI 预设头像**：
  - 内置 `MiniMax`、`Qwen`、`智谱 GLM`、`Gemini`、`OpenAI`、`DeepSeek`、`Claude`、`Kimi`、`Grok` 共 9 款 128×128 PNG 预设头像（位于 `scripts/assets/avatars/`），由 `GET /api/avatar-presets` 按修改时间热加载提供。
- **更新公开自动化任务引导仓库**：
  - 将「发现更多自动化任务 → 我也要出现在这里」弹窗中的示例仓库地址切换为 `YaoZenO/workdaddy-official-plugin`。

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
