#!/usr/bin/env bash
# Self-contained macOS .dmg builder for GitHub Actions (macos-latest).
# Assembles a clean WorkDaddy.app bundle directly from repository sources,
# bundles a pinned Node.js runtime + ws dependency, and packages a verified UDZO DMG.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

SOURCE_VERSION="$(sed -n "s/^const DAEMON_VERSION = '\([^']*\)';/\1/p" scripts/daemon.js | head -1)"
VERSION="${WORKDADDY_BUILD_VERSION:-$SOURCE_VERSION}"
if [[ ! "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Invalid version: $VERSION" >&2
  exit 2
fi

MAC_ARCH="${WORKDADDY_BUILD_ARCH:-arm64}"
case "$MAC_ARCH" in
  arm64)
    NODE_ARCH="arm64"
    ;;
  x64)
    NODE_ARCH="x64"
    ;;
  *)
    echo "Unsupported macOS arch: $MAC_ARCH (expected arm64 or x64)" >&2
    exit 2
    ;;
esac

NODE_VERSION="${WORKDADDY_NODE_VERSION:-22.23.1}"
NODE_TAR="node-v${NODE_VERSION}-darwin-${NODE_ARCH}.tar.gz"
WS_TGZ="ws-8.18.3.tgz"
WS_SHA256="424be604c8e7926fc29a1f067bf2dac256af3bcea62fe30395018bbaf8a9be2a"

TEMP="$(mktemp -d)"
trap 'rm -rf -- "$TEMP"' EXIT

mkdir -p release/macos "$TEMP/dmg"
APP="$TEMP/dmg/WorkDaddy.app"
SCRIPTS="$APP/Contents/Resources/scripts"
mkdir -p "$APP/Contents/MacOS" "$SCRIPTS/runtime/node" "$SCRIPTS/node_modules/ws" "$SCRIPTS/assets"

echo "==> Downloading Node.js v${NODE_VERSION} (darwin-${NODE_ARCH}) and verifying SHASUMS256"
curl --fail --location --retry 3 --silent --show-error \
  "https://nodejs.org/dist/v${NODE_VERSION}/SHASUMS256.txt" -o "$TEMP/SHASUMS256.txt"
EXPECTED_NODE_SHA="$(awk -v f="$NODE_TAR" '$2 == f { print $1 }' "$TEMP/SHASUMS256.txt")"
if [ -z "$EXPECTED_NODE_SHA" ]; then
  echo "Could not locate checksum for $NODE_TAR" >&2
  exit 2
fi
curl --fail --location --retry 3 --silent --show-error \
  "https://nodejs.org/dist/v${NODE_VERSION}/${NODE_TAR}" -o "$TEMP/$NODE_TAR"
ACTUAL_NODE_SHA="$(shasum -a 256 "$TEMP/$NODE_TAR" | awk '{ print $1 }')"
if [ "$ACTUAL_NODE_SHA" != "$EXPECTED_NODE_SHA" ]; then
  echo "Node.js SHA-256 mismatch: expected $EXPECTED_NODE_SHA, got $ACTUAL_NODE_SHA" >&2
  exit 2
fi
tar -xzf "$TEMP/$NODE_TAR" -C "$TEMP"
cp "$TEMP/node-v${NODE_VERSION}-darwin-${NODE_ARCH}/bin/node" "$SCRIPTS/runtime/node/node"
cp "$TEMP/node-v${NODE_VERSION}-darwin-${NODE_ARCH}/LICENSE" "$SCRIPTS/runtime/node/LICENSE"
chmod 755 "$SCRIPTS/runtime/node/node"

echo "==> Downloading ws@8.18.3"
curl --fail --location --retry 3 --silent --show-error \
  "https://registry.npmjs.org/ws/-/${WS_TGZ}" -o "$TEMP/$WS_TGZ"
ACTUAL_WS_SHA="$(shasum -a 256 "$TEMP/$WS_TGZ" | awk '{ print $1 }')"
if [ "$ACTUAL_WS_SHA" != "$WS_SHA256" ]; then
  echo "ws SHA-256 mismatch" >&2
  exit 2
fi
tar -xzf "$TEMP/$WS_TGZ" -C "$SCRIPTS/node_modules/ws" --strip-components=1

echo "==> Copying WorkDaddy scripts and assets"
cp scripts/*.js "$SCRIPTS/"
for shfile in install.sh relaunch-with-cdp.sh uninstall.sh apply-update.sh; do
  [ -f "scripts/$shfile" ] && cp "scripts/$shfile" "$SCRIPTS/$shfile" && chmod 755 "$SCRIPTS/$shfile"
done
cp -R scripts/builtin "$SCRIPTS/builtin"
[ -d scripts/builtin-overrides ] && cp -R scripts/builtin-overrides "$SCRIPTS/builtin-overrides"
cp scripts/assets/workdaddy-logo.svg scripts/assets/workdaddy-app-icon.svg \
  scripts/assets/workdaddy-app-icon-source.svg scripts/assets/workbuddy-buddy-mark.svg \
  "$SCRIPTS/assets/"
if [ -d scripts/assets/avatars ]; then
  cp -R scripts/assets/avatars "$SCRIPTS/assets/avatars"
fi
cp scripts/assets/WorkDaddy.icns "$APP/Contents/Resources/AppIcon.icns"
chmod 644 "$APP/Contents/Resources/AppIcon.icns"
printf 'workbuddy-cn\n' > "$SCRIPTS/profile-id.txt"

"$SCRIPTS/runtime/node/node" - "$SCRIPTS/daemon.js" "$VERSION" "$MAC_ARCH" <<'NODE'
const fs = require('node:fs');
const [file, version, arch] = process.argv.slice(2);
let source = fs.readFileSync(file, 'utf8');
source = source.replace(/^const DAEMON_VERSION = '[^']+';/m, `const DAEMON_VERSION = '${version}';`);
source = source.replace(/^const DAEMON_BUILD_ID = '[^']+';/m, `const DAEMON_BUILD_ID = 'release-${version}-macos-${arch}';`);
fs.writeFileSync(file, source);
NODE
"$SCRIPTS/runtime/node/node" --check "$SCRIPTS/daemon.js"
"$SCRIPTS/runtime/node/node" --check "$SCRIPTS/inject.js"
"$SCRIPTS/runtime/node/node" --check "$SCRIPTS/avatar-store.js"

cat > "$APP/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>zh_CN</string>
  <key>CFBundleDisplayName</key>
  <string>WorkDaddy</string>
  <key>CFBundleExecutable</key>
  <string>launcher</string>
  <key>CFBundleIconFile</key>
  <string>AppIcon</string>
  <key>CFBundleIconName</key>
  <string>AppIcon</string>
  <key>CFBundleIdentifier</key>
  <string>com.workbuddy.workdaddy</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>CFBundleName</key>
  <string>WorkDaddy</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleShortVersionString</key>
  <string>${VERSION}</string>
  <key>CFBundleVersion</key>
  <string>${VERSION}</string>
  <key>LSMinimumSystemVersion</key>
  <string>12.0</string>
  <key>LSUIElement</key>
  <true/>
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
EOF

cat > "$APP/Contents/MacOS/launcher" <<'LAUNCHER'
#!/usr/bin/env bash
set -uo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPTS_DIR="$APP_DIR/Resources/scripts"
NODE_BIN="$SCRIPTS_DIR/runtime/node/node"
PROFILE="${WBSWITCH_PROFILE:-workbuddy-cn}"
DATA_DIR="${WBSWITCH_DATA_DIR:-$HOME/Library/Application Support/WorkDaddy}"
UI_PORT="${WBSWITCH_PORT:-47832}"
CDP_PORT="${WBSWITCH_CDP_PORT:-9222}"

mkdir -p "$DATA_DIR"
export WBSWITCH_PROFILE="$PROFILE"
export WBSWITCH_DATA_DIR="$DATA_DIR"
export WBSWITCH_PORT="$UI_PORT"
export WBSWITCH_CDP_PORT="$CDP_PORT"
export PATH="$(dirname "$NODE_BIN"):$PATH"

# Start or reuse daemon
if ! curl -fsS "http://127.0.0.1:${UI_PORT}/api/status" >/dev/null 2>&1; then
  nohup "$NODE_BIN" --experimental-sqlite "$SCRIPTS_DIR/daemon.js" >> "$DATA_DIR/daemon.log" 2>&1 &
  for _ in $(seq 1 30); do
    curl -fsS "http://127.0.0.1:${UI_PORT}/api/status" >/dev/null 2>&1 && break
    sleep 0.2
  done
fi

# Locate WorkBuddy.app
WB_BIN="/Applications/WorkBuddy.app/Contents/MacOS/Electron"
if [ ! -x "$WB_BIN" ]; then
  osascript -e 'display dialog "未在 /Applications 中找到 WorkBuddy.app，请先安装官方 WorkBuddy 客户端。" buttons {"确定"} default button 1 with title "WorkDaddy"' >/dev/null 2>&1 || true
  exit 1
fi

# Ensure WorkBuddy is running with remote debugging enabled
if ! curl -fsS "http://127.0.0.1:${CDP_PORT}/json/version" >/dev/null 2>&1; then
  pkill -f "/Applications/WorkBuddy.app/Contents/MacOS/Electron" >/dev/null 2>&1 || true
  sleep 1
  nohup "$WB_BIN" --remote-debugging-port="$CDP_PORT" >> "$DATA_DIR/launcher.log" 2>&1 &
  for _ in $(seq 1 40); do
    curl -fsS "http://127.0.0.1:${CDP_PORT}/json/version" >/dev/null 2>&1 && break
    sleep 0.25
  done
fi

# Request component injection
curl -fsS -X POST "http://127.0.0.1:${UI_PORT}/api/inject" >/dev/null 2>&1 || true
LAUNCHER
chmod 755 "$APP/Contents/MacOS/launcher"

ln -s /Applications "$TEMP/dmg/Applications"
OUT="release/macos/WorkDaddy-${VERSION}-${MAC_ARCH}.dmg"
rm -f "$OUT"
echo "==> Packaging DMG: $OUT"
hdiutil create -volname "WorkDaddy" -srcfolder "$TEMP/dmg" -ov -format UDZO "$OUT"
hdiutil verify "$OUT"
ls -lh "$OUT"
