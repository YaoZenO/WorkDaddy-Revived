'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PATCH_MARKER = '/*wb-cdp-ok*/';

function readActiveVersion(rootDir) {
  const recordPath = path.join(rootDir, 'activation.record');
  try {
    if (fs.existsSync(recordPath)) {
      const lines = fs.readFileSync(recordPath, 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      for (const line of lines) {
        if (/^\d+\.\d+\.\d+(?:[.-][0-9A-Za-z]+)?$/.test(line)) {
          const candidate = path.join(rootDir, 'versions', line, 'WorkBuddy-app.exe');
          if (fs.existsSync(candidate)) return line;
        }
      }
    }
  } catch (_) {}

  const versionsDir = path.join(rootDir, 'versions');
  if (!fs.existsSync(versionsDir)) return null;
  try {
    const entries = fs.readdirSync(versionsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
      .map((d) => {
        const exe = path.join(versionsDir, d.name, 'WorkBuddy-app.exe');
        const asar = path.join(versionsDir, d.name, 'resources', 'app.asar');
        if (!fs.existsSync(exe) || !fs.existsSync(asar)) return null;
        return { name: d.name, mtimeMs: fs.statSync(exe).mtimeMs };
      })
      .filter(Boolean)
      .sort((a, b) => b.mtimeMs - a.mtimeMs);
    return entries.length ? entries[0].name : null;
  } catch (_) {
    return null;
  }
}

function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function ensureCdpUnblocked(verDir, dataDir, log) {
  const exePath = path.join(verDir, 'WorkBuddy-app.exe');
  const asarPath = path.join(verDir, 'resources', 'app.asar');
  if (!fs.existsSync(exePath) || !fs.existsSync(asarPath)) return false;

  const abuf = fs.readFileSync(asarPath);
  const headerSize = abuf.readUInt32LE(12);
  const dataOffset = abuf.readUInt32LE(4) + 8;
  const oldHeaderBuf = Buffer.from(abuf.slice(16, 16 + headerSize));
  const oldHeaderHash = sha256Hex(oldHeaderBuf);
  const headerJson = JSON.parse(oldHeaderBuf.toString('utf8'));

  const mainEntry = headerJson.files && headerJson.files.main && headerJson.files.main.files && headerJson.files.main.files['index.js'];
  if (!mainEntry || mainEntry.offset === undefined || mainEntry.size === undefined) return false;

  const mainOffset = dataOffset + Number(mainEntry.offset);
  const mainSize = Number(mainEntry.size);
  const mainStr = abuf.slice(mainOffset, mainOffset + mainSize).toString('utf8');

  // Pattern: <sep><cond>?stripBlockedDebugLaunchArgs(<arg>):[]
  const re = /([,=])([^,;=]+)\?(stripBlockedDebugLaunchArgs\([^)]*\):\[\])/;
  const match = re.exec(mainStr);
  if (!match) return false;

  const cond = match[2];
  const trimmedCond = cond.trim();
  if (trimmedCond === '0' || trimmedCond === 'false' || trimmedCond.startsWith('0&&')) {
    return false; // Already unblocked
  }

  const origFull = match[0];
  const condByteLen = Buffer.byteLength(cond, 'utf8');
  const replacementCond = '0' + ' '.repeat(condByteLen - 1);
  const patchedFull = match[1] + replacementCond + '?' + match[3];
  if (Buffer.byteLength(origFull, 'utf8') !== Buffer.byteLength(patchedFull, 'utf8')) {
    throw new Error('CDP patch length mismatch');
  }

  const origBuf = Buffer.from(origFull, 'utf8');
  const patchedBuf = Buffer.from(patchedFull, 'utf8');
  const relByteIdx = abuf.slice(mainOffset, mainOffset + mainSize).indexOf(origBuf);
  if (relByteIdx === -1) return false;

  // Backup originals before first modification
  if (dataDir) {
    const verName = path.basename(verDir);
    const bakDir = path.join(dataDir, 'cdp-patch-backups', verName);
    try {
      fs.mkdirSync(bakDir, { recursive: true });
      const asarBak = path.join(bakDir, 'app.asar');
      const exeBak = path.join(bakDir, 'WorkBuddy-app.exe');
      if (!fs.existsSync(asarBak)) fs.copyFileSync(asarPath, asarBak);
      if (!fs.existsSync(exeBak)) fs.copyFileSync(exePath, exeBak);
    } catch (_) {}
  }

  // 1. Patch main/index.js in-place
  patchedBuf.copy(abuf, mainOffset + relByteIdx);

  // 2. Update ASAR header integrity hashes for main/index.js in-place
  const integrity = mainEntry.integrity;
  if (integrity && integrity.algorithm === 'SHA256') {
    const newMainSlice = abuf.slice(mainOffset, mainOffset + mainSize);
    const newMainHash = sha256Hex(newMainSlice);
    const headerArea = abuf.slice(16, 16 + headerSize);

    const replaceHashInHeader = (oldHex, newHex) => {
      if (!oldHex || oldHex === newHex || oldHex.length !== newHex.length) return;
      const oldB = Buffer.from(oldHex, 'utf8');
      const newB = Buffer.from(newHex, 'utf8');
      let pos = 0;
      while ((pos = headerArea.indexOf(oldB, pos)) !== -1) {
        newB.copy(abuf, 16 + pos);
        pos += oldB.length;
      }
    };

    replaceHashInHeader(integrity.hash, newMainHash);
    if (Array.isArray(integrity.blocks) && integrity.blockSize > 0) {
      for (let i = 0; i < integrity.blocks.length; i++) {
        const bStart = i * integrity.blockSize;
        const bEnd = Math.min(mainSize, bStart + integrity.blockSize);
        const newBlockHash = sha256Hex(newMainSlice.slice(bStart, bEnd));
        replaceHashInHeader(integrity.blocks[i], newBlockHash);
      }
    }
  }

  // 3. Recompute ASAR header SHA256 and update WorkBuddy-app.exe in-place
  const newHeaderHash = sha256Hex(abuf.slice(16, 16 + headerSize));
  const ebuf = fs.readFileSync(exePath);
  const oldH = Buffer.from(oldHeaderHash, 'utf8');
  const newH = Buffer.from(newHeaderHash, 'utf8');
  let exePos = 0;
  let updatedExe = 0;
  while ((exePos = ebuf.indexOf(oldH, exePos)) !== -1) {
    newH.copy(ebuf, exePos);
    updatedExe++;
    exePos += oldH.length;
  }

  fs.writeFileSync(asarPath, abuf);
  if (updatedExe > 0) {
    fs.writeFileSync(exePath, ebuf);
  }
  if (typeof log === 'function') {
    log(`[cdp-compat] 已为 WorkBuddy ${path.basename(verDir)} 解除调试端口限制（更新 ${updatedExe} 处校验哈希）`);
  }
  return true;
}

function resolveAndPatchWorkBuddyBinary(binary, dataDir, log) {
  if (process.platform !== 'win32' || !binary) return binary;
  try {
    const base = path.basename(binary).toLowerCase();
    let verDir = null;
    if (base === 'workbuddy.exe') {
      const rootDir = path.dirname(binary);
      const activeVer = readActiveVersion(rootDir);
      if (activeVer) verDir = path.join(rootDir, 'versions', activeVer);
    } else if (base === 'workbuddy-app.exe') {
      verDir = path.dirname(binary);
    }
    if (!verDir) return binary;

    const appExe = path.join(verDir, 'WorkBuddy-app.exe');
    if (!fs.existsSync(appExe)) return binary;

    try {
      ensureCdpUnblocked(verDir, dataDir, log);
    } catch (err) {
      if (typeof log === 'function') {
        log('[cdp-compat] 自动解除调试端口限制失败（将尝试继续启动）: ' + (err && err.message || err));
      }
    }
    return appExe;
  } catch (_) {
    return binary;
  }
}

module.exports = { resolveAndPatchWorkBuddyBinary, ensureCdpUnblocked, PATCH_MARKER };
