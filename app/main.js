// Оболочка «Шах и ульта»: окно на весь экран, игра лежит внутри, обновления скачиваются с сайта игры.
const { app, BrowserWindow, protocol, net, ipcMain, shell, Menu } = require('electron'), path = require('path'), fs = require('fs'), crypto = require('crypto');
const WEB = process.env.SHAH_WEB || 'https://valerachronosphereeee-boop.github.io/shah-i-ulta/', IN = path.join(__dirname, 'game');
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', woff2: 'font/woff2', bin: 'application/octet-stream' };
for (const [k, v] of [['force_high_performance_gpu'], ['ignore-gpu-blocklist'], ['disable-background-timer-throttling'], ['disable-renderer-backgrounding'], ['disable-features', 'WebRtcHideLocalIpsWithMdns,CalculateNativeWinOcclusion'], ['autoplay-policy', 'no-user-gesture-required']]) app.commandLine.appendSwitch(k, v);
if (process.env.SHAH_TEST) app.setPath('userData', process.env.SHAH_TEST); else if (!app.requestSingleInstanceLock()) app.quit();
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
const ver = d => { try { return String(JSON.parse(fs.readFileSync(path.join(d, 'version.json'), 'utf8')).v); } catch { return ''; } }, upd = () => path.join(app.getPath('userData'), 'update');
let root = IN, win; Menu.setApplicationMenu(null);
// новая версия: только файлы из списка, каждый сверяется по sha256, папка подменяется целиком
async function update() {
  const get = async f => { const r = await net.fetch(WEB + f, { cache: 'no-store' }); if (!r.ok) throw new Error(f + ' ' + r.status); return Buffer.from(await r.arrayBuffer()); };
  try {
    const raw = await get('version.json?t=' + Date.now()), m = JSON.parse(raw.toString('utf8')), cur = ver(root); if (!/^\d{6,14}$/.test(m.v) || !(m.v > cur) || !m.files) return; const tmp = upd() + '.new'; fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
    for (const [f, [n, h]] of Object.entries(m.files)) { if (!/^[\w][\w./-]*$/.test(f) || f.includes('..')) throw new Error('имя ' + f); const ok = b => b.length === n && crypto.createHash('sha256').update(b).digest('hex') === h, old = path.join(root, f); let b = fs.existsSync(old) ? fs.readFileSync(old) : null; if (!b || !ok(b)) { b = await get(f + '?v=' + m.v); if (!ok(b)) throw new Error('сумма ' + f); } const to = path.join(tmp, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, b); }
    fs.writeFileSync(path.join(tmp, 'version.json'), raw); fs.rmSync(upd(), { recursive: true, force: true }); fs.renameSync(tmp, upd()); if (win) win.webContents.send('updated');
  } catch (e) { console.log('обновление:', e.message); }
}
app.whenReady().then(() => {
  if (ver(upd()) > ver(IN)) root = upd();
  protocol.handle('app', q => { const p = decodeURIComponent(new URL(q.url).pathname).replace(/^\/+/, '') || 'index.html', f = path.normalize(path.join(root, p)); if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return new Response('нет', { status: 404 }); const b = fs.readFileSync(f); return new Response(b, { headers: { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream', 'content-length': String(b.length), 'cache-control': 'no-store' } }); });
  win = new BrowserWindow({ width: 1280, height: 760, minWidth: 720, minHeight: 480, show: false, fullscreen: !process.env.SHAH_TEST, backgroundColor: '#0d0f22', title: 'Шах и ульта', icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  win.once('ready-to-show', () => win.show()); win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && (k.key === 'F11' || (k.key === 'Enter' && k.alt))) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; }); win.webContents.on('will-navigate', (e, u) => { if (!u.startsWith('app://game/')) e.preventDefault(); });
  win.webContents.session.setPermissionRequestHandler((w, p, cb) => cb(['clipboard-read', 'clipboard-sanitized-write', 'fullscreen'].includes(p)));
  ipcMain.on('full', () => win.setFullScreen(!win.isFullScreen())); ipcMain.on('quit', () => app.quit()); ipcMain.on('restart', () => { app.relaunch(); app.quit(); });
  app.on('second-instance', () => { if (win.isMinimized()) win.restore(); win.focus(); }); win.loadURL('app://game/index.html'); setTimeout(update, process.env.SHAH_TEST ? 500 : 6000);
}); app.on('window-all-closed', () => app.quit());
