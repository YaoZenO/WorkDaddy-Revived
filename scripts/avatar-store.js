'use strict';

const dns = require('dns');
const fs = require('fs');
const net = require('net');
const path = require('path');
const { replaceFileWithRetry } = require('./atomic-file-write.js');

const UID_RE = /^[A-Za-z0-9_-]{1,128}$/;
const PRESET_ID_RE = /^[a-z0-9][a-z0-9_-]{1,48}$/;
const CACHED_DATA_URL_RE = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;
const IMAGE_MIME_MAP = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};
const MAX_FETCH_BYTES = 2 * 1024 * 1024;
const MAX_CACHE_DATA_URL_BYTES = 65536;
const DEFAULT_FETCH_TIMEOUT_MS = 8000;
const DEFAULT_MAX_REDIRECTS = 2;

function isBlockedIpv4(ip) {
  const parts = ip.split('.').map((part) => Number(part));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

function parseIpv6Bytes(ip) {
  const clean = ip.split('%')[0].toLowerCase();
  let normalized = clean;
  // Handle dotted-quad IPv4 suffix (e.g. ::ffff:127.0.0.1)
  const lastColon = clean.lastIndexOf(':');
  if (lastColon >= 0 && clean.slice(lastColon + 1).includes('.')) {
    const v4 = clean.slice(lastColon + 1);
    if (net.isIP(v4) !== 4) return null;
    const octets = v4.split('.').map(Number);
    const hi = ((octets[0] << 8) | octets[1]).toString(16);
    const lo = ((octets[2] << 8) | octets[3]).toString(16);
    normalized = clean.slice(0, lastColon + 1) + hi + ':' + lo;
  }
  const halves = normalized.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - (left.length + right.length);
  if ((halves.length === 1 && missing !== 0) || (halves.length === 2 && missing < 0)) return null;
  const groups = halves.length === 2 ? [...left, ...Array(missing).fill('0'), ...right] : left;
  if (groups.length !== 8) return null;
  const bytes = Buffer.alloc(16);
  for (let i = 0; i < 8; i++) {
    if (!/^[0-9a-f]{1,4}$/.test(groups[i])) return null;
    const val = parseInt(groups[i], 16);
    bytes[i * 2] = (val >> 8) & 0xff;
    bytes[i * 2 + 1] = val & 0xff;
  }
  return bytes;
}

function isBlockedIp(rawIp) {
  let ip = String(rawIp || '').trim().toLowerCase();
  if (ip.startsWith('[') && ip.endsWith(']')) ip = ip.slice(1, -1);
  ip = ip.split('%')[0];
  const family = net.isIP(ip);
  if (family === 4) return isBlockedIpv4(ip);
  if (family !== 6) return true;
  const bytes = parseIpv6Bytes(ip);
  if (!bytes) return true;
  // :: (unspecified) and ::1 (loopback)
  const first15Zero = bytes.subarray(0, 15).every((b) => b === 0);
  if (first15Zero && (bytes[15] === 0 || bytes[15] === 1)) return true;
  // IPv4-mapped IPv6 ::ffff:0:0/96
  const isV4Mapped = bytes.subarray(0, 10).every((b) => b === 0) && bytes[10] === 0xff && bytes[11] === 0xff;
  if (isV4Mapped) {
    const v4 = `${bytes[12]}.${bytes[13]}.${bytes[14]}.${bytes[15]}`;
    return isBlockedIpv4(v4);
  }
  // ULA fc00::/7
  if ((bytes[0] & 0xfe) === 0xfc) return true;
  // Link-local fe80::/10
  if (bytes[0] === 0xfe && (bytes[1] & 0xc0) === 0x80) return true;
  // Multicast ff00::/8
  if (bytes[0] === 0xff) return true;
  return false;
}

async function assertSafeAvatarUrl(rawUrl, lookupFn = dns.promises.lookup) {
  const input = String(rawUrl || '').trim();
  if (!input || input.length > 4096) throw new Error('头像地址无效');
  let url;
  try {
    url = new URL(input);
  } catch (_) {
    throw new Error('头像地址格式无效');
  }
  if (url.protocol !== 'https:') throw new Error('仅支持 HTTPS 头像地址');
  if (url.username || url.password) throw new Error('头像地址不允许包含凭据');
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (!host || host === 'localhost' || host.endsWith('.localhost')) {
    throw new Error('不允许访问本机地址');
  }
  const unbracketed = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  if (net.isIP(unbracketed)) {
    if (isBlockedIp(unbracketed)) throw new Error('不允许访问私网或本机地址');
    return url.href;
  }
  let records;
  try {
    records = await lookupFn(host, { all: true });
  } catch (_) {
    throw new Error('无法解析头像域名');
  }
  if (!Array.isArray(records) || !records.length) throw new Error('无法解析头像域名');
  for (const record of records) {
    const addr = record && typeof record === 'object' ? record.address : record;
    if (isBlockedIp(addr)) throw new Error('不允许访问私网或本机地址');
  }
  return url.href;
}

function cancelResponseBody(res) {
  try {
    if (res && res.body && typeof res.body.cancel === 'function') {
      res.body.cancel().catch(() => {});
    }
  } catch (_) {}
}

async function readResponseBufferWithLimit(res, maxBytes, abortController) {
  const clHeader = res.headers && typeof res.headers.get === 'function' ? res.headers.get('content-length') : null;
  if (clHeader != null && clHeader !== '') {
    const declared = Number(clHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      cancelResponseBody(res);
      if (abortController) abortController.abort();
      throw new Error('头像文件过大');
    }
  }
  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const buf = Buffer.isBuffer(value) ? value : Buffer.from(value);
        total += buf.length;
        if (total > maxBytes) {
          reader.cancel().catch(() => {});
          if (abortController) abortController.abort();
          throw new Error('头像文件过大');
        }
        chunks.push(buf);
      }
      return Buffer.concat(chunks, total);
    } catch (error) {
      try { reader.cancel().catch(() => {}); } catch (_) {}
      throw error;
    }
  }
  if (res.body && typeof res.body[Symbol.asyncIterator] === 'function') {
    const chunks = [];
    let total = 0;
    for await (const chunk of res.body) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > maxBytes) {
        cancelResponseBody(res);
        if (abortController) abortController.abort();
        throw new Error('头像文件过大');
      }
      chunks.push(buf);
    }
    return Buffer.concat(chunks, total);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > maxBytes) throw new Error('头像文件过大');
  return buf;
}

async function fetchAvatarImage(rawUrl, options = {}) {
  const fetchFn = options.fetch || globalThis.fetch;
  const lookupFn = options.lookup || dns.promises.lookup;
  const maxBytes = Number.isInteger(options.maxBytes) && options.maxBytes > 0 ? options.maxBytes : MAX_FETCH_BYTES;
  const timeoutMs = Number.isInteger(options.timeoutMs) && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_FETCH_TIMEOUT_MS;
  const maxRedirects = Number.isInteger(options.maxRedirects) && options.maxRedirects >= 0 ? options.maxRedirects : DEFAULT_MAX_REDIRECTS;
  if (typeof fetchFn !== 'function') {
    return { ok: true, dataUrl: null, expired: false, error: '当前环境不支持 fetch' };
  }
  let currentUrl = String(rawUrl || '').trim();
  for (let hop = 0; hop <= maxRedirects; hop++) {
    let safeUrl;
    try {
      safeUrl = await assertSafeAvatarUrl(currentUrl, lookupFn);
    } catch (error) {
      return { ok: true, dataUrl: null, expired: false, blocked: true, error: error.message };
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    if (timer && typeof timer.unref === 'function') timer.unref();
    try {
      const res = await fetchFn(safeUrl, { method: 'GET', redirect: 'manual', signal: controller.signal });
      if ([301, 302, 303, 307, 308].includes(res.status)) {
        const location = res.headers && typeof res.headers.get === 'function' ? res.headers.get('location') : '';
        cancelResponseBody(res);
        clearTimeout(timer);
        if (hop >= maxRedirects) return { ok: true, dataUrl: null, expired: false, error: '头像重定向次数过多' };
        if (!location) return { ok: true, dataUrl: null, expired: false, error: '头像重定向缺少目标' };
        try {
          currentUrl = new URL(location, safeUrl).href;
        } catch (_) {
          return { ok: true, dataUrl: null, expired: false, error: '头像重定向地址无效' };
        }
        continue;
      }
      if (res.status === 403 || res.status === 404) {
        cancelResponseBody(res);
        clearTimeout(timer);
        return { ok: true, dataUrl: null, expired: true };
      }
      if (!res.ok) {
        cancelResponseBody(res);
        clearTimeout(timer);
        return { ok: true, dataUrl: null, expired: false, error: `HTTP ${res.status}` };
      }
      const rawType = res.headers && typeof res.headers.get === 'function' ? String(res.headers.get('content-type') || '') : '';
      const mimeMatch = /^image\/(png|jpe?g|webp|gif)\b/i.exec(rawType.trim());
      if (!mimeMatch) {
        cancelResponseBody(res);
        clearTimeout(timer);
        return { ok: true, dataUrl: null, expired: false, error: '头像响应不是有效图片' };
      }
      const mime = 'image/' + (mimeMatch[1].toLowerCase() === 'jpg' ? 'jpeg' : mimeMatch[1].toLowerCase());
      const buf = await readResponseBufferWithLimit(res, maxBytes, controller);
      clearTimeout(timer);
      if (!buf.length) return { ok: true, dataUrl: null, expired: false, error: '头像内容为空' };
      return { ok: true, dataUrl: `data:${mime};base64,${buf.toString('base64')}`, expired: false };
    } catch (error) {
      clearTimeout(timer);
      return { ok: true, dataUrl: null, expired: false, error: String((error && error.message) || error) };
    }
  }
  return { ok: true, dataUrl: null, expired: false, error: '头像重定向次数过多' };
}

function createAvatarStore(options = {}) {
  const assetsDir = options.assetsDir || path.join(__dirname, 'assets', 'avatars');
  const cacheDir = options.cacheDir || '';
  const replaceFile = options.replaceFile || replaceFileWithRetry;
  const log = typeof options.log === 'function' ? options.log : () => {};

  let presetCache = { mtimeMs: -1, presets: [] };
  const avatarCache = new Map();

  function loadPresets() {
    const manifestPath = path.join(assetsDir, 'manifest.json');
    let stat;
    try {
      stat = fs.statSync(manifestPath);
    } catch (_) {
      return [];
    }
    if (presetCache.mtimeMs === stat.mtimeMs) return presetCache.presets;
    let raw;
    try {
      raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    } catch (error) {
      log(`[avatar] 读取 preset manifest 失败: ${error.message}`);
      return [];
    }
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const presets = [];
    for (const entry of raw) {
      if (!entry || typeof entry !== 'object') continue;
      const id = String(entry.id || '').trim();
      const label = String(entry.label || id).trim();
      const file = String(entry.file || '').trim();
      const group = String(entry.group || 'original').trim();
      if (!PRESET_ID_RE.test(id) || seen.has(id)) continue;
      if (!file || path.basename(file) !== file || file.includes('\0')) continue;
      const ext = path.extname(file).toLowerCase();
      const mime = IMAGE_MIME_MAP[ext];
      if (!mime) continue;
      const fullPath = path.join(assetsDir, file);
      try {
        const buf = fs.readFileSync(fullPath);
        if (!buf.length) continue;
        seen.add(id);
        presets.push({
          id,
          label,
          group,
          src: `data:${mime};base64,${buf.toString('base64')}`,
        });
      } catch (error) {
        log(`[avatar] 跳过缺失或不可读预设 ${file}: ${error.message}`);
      }
    }
    presetCache = { mtimeMs: stat.mtimeMs, presets };
    return presets;
  }

  function cacheFileFor(uid) {
    if (!cacheDir || !UID_RE.test(String(uid || ''))) return null;
    return path.join(cacheDir, `${uid}.json`);
  }

  function getCachedAvatar(uid) {
    const id = String(uid || '').trim();
    if (!UID_RE.test(id)) return '';
    if (avatarCache.has(id)) return avatarCache.get(id);
    const file = cacheFileFor(id);
    if (!file || !fs.existsSync(file)) {
      avatarCache.set(id, '');
      return '';
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      const src = parsed && typeof parsed.src === 'string' && CACHED_DATA_URL_RE.test(parsed.src) && parsed.src.length <= MAX_CACHE_DATA_URL_BYTES
        ? parsed.src
        : '';
      avatarCache.set(id, src);
      return src;
    } catch (_) {
      avatarCache.set(id, '');
      return '';
    }
  }

  function saveCachedAvatar(uid, dataUrl, sourceUrl = '') {
    const id = String(uid || '').trim();
    if (!UID_RE.test(id)) throw new Error('uid 格式无效');
    const src = String(dataUrl || '').trim();
    if (!CACHED_DATA_URL_RE.test(src) || src.length > MAX_CACHE_DATA_URL_BYTES) {
      throw new Error('头像缩略图格式无效或过大');
    }
    const file = cacheFileFor(id);
    if (!file) throw new Error('头像缓存目录未配置');
    fs.mkdirSync(cacheDir, { recursive: true, mode: 0o700 });
    const payload = JSON.stringify({
      src,
      sourceUrl: typeof sourceUrl === 'string' ? sourceUrl.slice(0, 2048) : '',
      updatedAt: Date.now(),
    }) + '\n';
    replaceFile(file, payload, 0o600);
    avatarCache.set(id, src);
    return src;
  }

  function deleteCachedAvatar(uid) {
    const id = String(uid || '').trim();
    if (!UID_RE.test(id)) return false;
    avatarCache.delete(id);
    const file = cacheFileFor(id);
    if (!file) return false;
    try {
      if (fs.existsSync(file)) {
        fs.unlinkSync(file);
        return true;
      }
    } catch (_) {}
    return false;
  }

  return {
    loadPresets,
    getCachedAvatar,
    saveCachedAvatar,
    deleteCachedAvatar,
  };
}

module.exports = {
  isBlockedIp,
  assertSafeAvatarUrl,
  fetchAvatarImage,
  createAvatarStore,
  MAX_FETCH_BYTES,
  MAX_CACHE_DATA_URL_BYTES,
};
