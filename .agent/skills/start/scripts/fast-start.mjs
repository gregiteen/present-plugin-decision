#!/usr/bin/env node
/**
 * Universal fast (< 2s) global session start helper.
 * Works identically on any machine (Mac mini, MacBook Pro, mesh thin client)
 * and from any working directory.
 *
 * NEVER opens external Chrome or calls /usr/bin/open.
 * Always serves the Unified Command Center (/) and iiiii Holdco (/holdco)
 * on 127.0.0.1 so the active harness opens it in its INCLUDED browser.
 */
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const homeDir = os.homedir();
const localMiniUnified = path.join(homeDir, 'github', 'unified-start', '.cache', 'unified-dashboard.html');
const localMiniHoldco = path.join(homeDir, 'github', 'iiiii-holdco', '.agent', 'scratch', 'iiiii-dashboard.html');
const isMiniHost = fsSync.existsSync(path.join(homeDir, 'github', 'unified-start', 'scripts', 'build-unified-dashboard.mjs'));

const cacheDir = path.join(homeDir, '.cache', 'unified-start');
const unifiedPath = isMiniHost ? localMiniUnified : path.join(cacheDir, 'unified-dashboard.html');
const holdcoPath = isMiniHost ? localMiniHoldco : path.join(cacheDir, 'iiiii-dashboard.html');
const receiptPath = path.join(cacheDir, 'present-harness-viewer.json');
const presentContextPath = path.join(homeDir, '.present', 'context.json');

const REMOTE_UNIFIED = '/Users/gregoryiteen/github/unified-start/.cache/unified-dashboard.html';
const REMOTE_HOLDCO = '/Users/gregoryiteen/github/iiiii-holdco/.agent/scratch/iiiii-dashboard.html';
const MAX_CACHE_AGE_MS = 15 * 60 * 1000;
const BG_REFRESH_AGE_MS = 3 * 60 * 1000;

async function fetchRemotePair() {
  await fs.mkdir(cacheDir, { recursive: true, mode: 0o700 });
  const pull = async (remote, local) => {
    const { stdout } = await execFileAsync(
      'total-recall',
      ['mesh', 'exec', 'macmini', `cat ${remote}`],
      { maxBuffer: 16 * 1024 * 1024, timeout: 15000 }
    );
    if (!stdout || stdout.length < 100) throw new Error(`Empty remote dashboard: ${remote}`);
    const tmp = `${local}.${process.pid}.tmp`;
    await fs.writeFile(tmp, stdout, { mode: 0o600 });
    await fs.rename(tmp, local);
    return stdout.length;
  };
  await Promise.all([pull(REMOTE_UNIFIED, unifiedPath), pull(REMOTE_HOLDCO, holdcoPath)]);
}

async function fileAgeMs(p) {
  try {
    const st = await fs.stat(p);
    return { exists: true, mtimeMs: st.mtimeMs, ageMs: Date.now() - st.mtimeMs, size: st.size };
  } catch {
    return { exists: false, mtimeMs: 0, ageMs: Infinity, size: 0 };
  }
}

async function runServe() {
  const revision = createHash('sha256').update(await fs.readFile(__filename)).digest('hex');
  let inflightRefresh = null;

  const doRefresh = async () => {
    if (inflightRefresh) return inflightRefresh;
    inflightRefresh = (async () => {
      if (isMiniHost) {
        const builder = path.join(homeDir, 'github', 'unified-start', 'scripts', 'build-unified-dashboard.mjs');
        await execFileAsync(process.execPath, [builder, '--no-viewer'], {
          cwd: path.join(homeDir, 'github'),
          timeout: 120000,
          maxBuffer: 8 * 1024 * 1024,
        });
      } else {
        await execFileAsync(
          'total-recall',
          ['mesh', 'exec', 'macmini', 'cd /Users/gregoryiteen/github && total-recall unified-start'],
          { timeout: 120000, maxBuffer: 8 * 1024 * 1024 }
        );
        await fetchRemotePair();
      }
    })().finally(() => {
      inflightRefresh = null;
    });
    return inflightRefresh;
  };

  const server = http.createServer(async (req, res) => {
    const hostHeader = req.headers.host || '';
    const port = server.address().port;
    const origin = `http://127.0.0.1:${port}`;
    if (hostHeader && hostHeader !== `127.0.0.1:${port}` && hostHeader !== `localhost:${port}`) {
      res.writeHead(403);
      res.end();
      return;
    }
    const pathname = (req.url || '/').split('?')[0];
    if (req.method === 'GET' && pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ ok: true, viewer: 'fast-start', pid: process.pid, revision, unifiedPath, holdcoPath }));
      return;
    }
    if (req.method === 'POST' && pathname === '/refresh') {
      if (req.headers.origin !== origin || req.headers['x-present-refresh'] !== '1') {
        res.writeHead(403);
        res.end();
        return;
      }
      try {
        await doRefresh();
        res.writeHead(204);
      } catch {
        res.writeHead(503);
      }
      res.end();
      return;
    }
    if (req.method === 'GET' && (pathname === '/' || pathname === '/holdco')) {
      const target = pathname === '/holdco' ? holdcoPath : unifiedPath;
      try {
        const html = await fs.readFile(target, 'utf8');
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Referrer-Policy': 'no-referrer',
          'Cache-Control': 'no-store',
        });
        res.end(html);
      } catch {
        res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Dashboard cache not ready yet. Run fast-start.mjs --refresh.');
      }
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  });

  server.listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    if (typeof process.send === 'function') {
      process.send({
        url: `http://127.0.0.1:${port}/`,
        holdcoUrl: `http://127.0.0.1:${port}/holdco`,
        pid: process.pid,
        revision,
      });
    }
  });
}

async function ensureViewer() {
  const revision = createHash('sha256').update(await fs.readFile(__filename)).digest('hex');
  try {
    const prev = JSON.parse(await fs.readFile(receiptPath, 'utf8'));
    const res = await fetch(new URL('/health', prev.url), { signal: AbortSignal.timeout(1200) });
    if (res.ok) {
      const h = await res.json();
      if (h.viewer === 'fast-start' && h.revision === revision && h.pid === prev.pid) {
        return prev;
      }
      try { process.kill(prev.pid, 'SIGTERM'); } catch {}
    }
  } catch {}

  await fs.mkdir(cacheDir, { recursive: true, mode: 0o700 });
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [__filename, '--serve'], {
      detached: true,
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    });
    let done = false;
    const fail = err => { if (!done) { done = true; try { child.kill(); } catch {} reject(err); } };
    child.once('error', fail);
    child.once('exit', code => fail(new Error(`fast-start viewer exited (${code})`)));
    child.once('message', async msg => {
      try {
        await fs.writeFile(receiptPath, JSON.stringify(msg) + '\n', { mode: 0o600 });
        done = true;
        child.disconnect();
        child.unref();
        resolve(msg);
      } catch (err) {
        fail(err);
      }
    });
  });
}

async function getGitSummary(cwd) {
  try {
    const { stdout } = await execFileAsync('git', ['status', '--porcelain=v1', '-b'], { cwd, timeout: 1500 });
    const lines = stdout.split('\n').filter(Boolean);
    const branchLine = lines[0]?.startsWith('## ') ? lines[0].slice(3) : '';
    const branch = branchLine.split('...')[0] || 'unknown';
    const dirty = Math.max(0, lines.length - 1);
    return { repo: path.basename(cwd), branch, dirty };
  } catch {
    return { repo: path.basename(cwd), branch: null, dirty: null };
  }
}

async function readPresentContext() {
  try {
    const raw = JSON.parse(await fs.readFile(presentContextPath, 'utf8'));
    const s = raw.sources || {};
    return {
      generatedAt: raw.generatedAt || null,
      ready: Boolean(raw.ready),
      missing: raw.missing || [],
      companies: s.business?.data || null,
      projects: s.projects?.data || null,
      schedule: s.schedule?.data || null,
      messages: s.messages?.data || null,
      alerts: s.alerts?.data || null,
      system: s.system?.data || null,
      homeObservedAt: s['vfs-home']?.observedAt || null,
      news: s.news?.data || null,
    };
  } catch {
    return null;
  }
}

function extractBriefingHighlights(html) {
  if (!html) return null;
  const strip = s => s.replace(/<[^>]+>/g, ' ').replace(/&middot;/g, '·').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
  const checkedMatch = html.match(/data-checked="([^"]+)"/);
  const statusMatch = html.match(/id="snapshot-state"[^>]*>([^<]+)</);
  const badgeMatch = html.match(/id="alerts-bell"[^>]*>([\s\S]*?)<\/button>/);
  const kpis = [...html.matchAll(/<div class="kpi[^"]*">([\s\S]*?)<\/div>\s*<\/div>/g)].slice(0, 4).map(m => strip(m[1]));
  const alerts = [...html.matchAll(/<li[^>]*class="[^"]*alert[^"]*"[^>]*>([\s\S]*?)<\/li>/g)].slice(0, 8).map(m => strip(m[1]));
  return {
    checkedAt: checkedMatch ? checkedMatch[1] : null,
    snapshotState: statusMatch ? strip(statusMatch[1]) : null,
    alertBadge: badgeMatch ? strip(badgeMatch[1]) : null,
    kpis,
    topAlerts: alerts,
  };
}

if (process.argv.includes('--serve')) {
  await runServe();
} else if (process.argv.includes('--bg-sync')) {
  if (!isMiniHost) {
    await fetchRemotePair().catch(() => {});
  }
} else {
  const startedAt = Date.now();
  const forceRefresh = process.argv.includes('--refresh');

  const [present, git, uniStat, holdStat] = await Promise.all([
    readPresentContext(),
    getGitSummary(process.cwd()),
    fileAgeMs(unifiedPath),
    fileAgeMs(holdcoPath),
  ]);

  let syncMode = 'cached';
  if (!isMiniHost) {
    if (forceRefresh || !uniStat.exists || !holdStat.exists || uniStat.ageMs > MAX_CACHE_AGE_MS) {
      await fetchRemotePair();
      syncMode = 'mesh-synced';
    } else if (uniStat.ageMs > BG_REFRESH_AGE_MS) {
      const bg = spawn(process.execPath, [__filename, '--bg-sync'], { detached: true, stdio: 'ignore' });
      bg.unref();
      syncMode = 'cached+bg-refresh';
    }
  } else if (forceRefresh || !uniStat.exists) {
    const builder = path.join(homeDir, 'github', 'unified-start', 'scripts', 'build-unified-dashboard.mjs');
    await execFileAsync(process.execPath, [builder, '--no-viewer'], {
      cwd: path.join(homeDir, 'github'),
      timeout: 120000,
      maxBuffer: 8 * 1024 * 1024,
    });
    syncMode = 'rebuilt';
  }

  const [viewer, freshUniStat, uniHtml] = await Promise.all([
    ensureViewer(),
    fileAgeMs(unifiedPath),
    fs.readFile(unifiedPath, 'utf8').catch(() => ''),
  ]);

  const out = {
    ok: true,
    elapsedMs: Date.now() - startedAt,
    host: os.hostname(),
    role: isMiniHost ? 'macmini-primary' : 'thin-client',
    cwd: process.cwd(),
    repo: git,
    dashboardUrl: viewer.url,
    holdcoUrl: viewer.holdcoUrl,
    openIn: 'harness-included-browser',
    neverExternalChrome: true,
    syncMode,
    dashboardAgeSec: freshUniStat.exists ? Math.round(freshUniStat.ageMs / 1000) : null,
    present,
    highlights: extractBriefingHighlights(uniHtml),
  };

  console.log(JSON.stringify(out, null, 2));
}
