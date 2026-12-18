// Kompüter proqramı (Windows / macOS / Linux) — Electron
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// Çökmə jurnalı: istifadəçi qovluğunda crash.log
const logFile = () => path.join(app.getPath('userData'), 'crash.log');
function logCrash(msg) { try { fs.appendFileSync(logFile(), new Date().toISOString() + ' ' + msg + '\n'); } catch (e) { /* yazılmadı */ } }
let gpuCrashes = 0;

function createWindow() {
  const win = new BrowserWindow({
    width: 1320, height: 860, minWidth: 380, minHeight: 600,
    title: 'Şkaf Cızım', backgroundColor: '#ffffff',
    icon: path.join(__dirname, '..', 'www', 'icons', 'icon-512.png'),
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  win.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
  // xaricə yalnız veb, poçt və telefon linkləri açılır (file:, smb: və s. proqram işə sala bilər)
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^(https?:|mailto:|tel:)/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  // Səhifə çöksə (ağ ekran) — avtomatik yenidən yüklə; proqram son yerə qayıdır
  let reloads = 0, last = 0;
  win.webContents.on('render-process-gone', (e, d) => {
    logCrash('render-process-gone: ' + d.reason + ' (' + d.exitCode + ')');
    if (d.reason === 'clean-exit') return;
    const now = Date.now(); reloads = now - last < 60000 ? reloads + 1 : 1; last = now;
    if (reloads <= 3) setTimeout(() => { if (!win.isDestroyed()) win.reload(); }, 400);
  });
  win.webContents.on('unresponsive', () => logCrash('unresponsive'));
  // Electron 35+: məlumat hadisə obyektinin içindədir (köhnə arqumentlər artıq istifadə olunmur)
  win.webContents.on('console-message', ev => { if (ev && ev.level === 'error') logCrash('console: ' + String(ev.message).slice(0, 500) + (ev.sourceId ? ' @' + ev.sourceId + ':' + ev.lineNumber : '')); });
}
// Qrafika prosesi çöksə: jurnal; 2-dən çox olsa növbəti açılışda GPU-suz rejim
app.on('child-process-gone', (e, d) => {
  if (d.type === 'GPU') { gpuCrashes++; logCrash('gpu-gone: ' + d.reason); if (gpuCrashes >= 2) { try { fs.writeFileSync(path.join(app.getPath('userData'), 'no-gpu'), '1'); } catch (er) { /* yox */ } } }
});
try { if (fs.existsSync(path.join(app.getPath('userData'), 'no-gpu'))) app.disableHardwareAcceleration(); } catch (e) { /* yox */ }

Menu.setApplicationMenu(Menu.buildFromTemplate([
  { label: 'Fayl', submenu: [{ role: 'reload', label: 'Yenilə' }, { role: 'toggleDevTools', label: 'Tərtibatçı alətləri' }, { label: 'Çökmə jurnalını aç', click: () => shell.openPath(logFile()) }, { label: 'Qrafikanı yenidən aç (GPU)', click: () => { try { fs.unlinkSync(path.join(app.getPath('userData'), 'no-gpu')); } catch (e) { /* yox */ } app.relaunch(); app.exit(0); } }, { type: 'separator' }, { role: 'quit', label: 'Çıxış' }] },
  { label: 'Redaktə', submenu: [{ role: 'undo', label: 'Geri' }, { role: 'redo', label: 'İrəli' }, { type: 'separator' }, { role: 'cut', label: 'Kəs' }, { role: 'copy', label: 'Kopyala' }, { role: 'paste', label: 'Yapışdır' }, { role: 'selectAll', label: 'Hamısını seç' }] },
  { label: 'Görünüş', submenu: [{ role: 'zoomIn', label: 'Böyüt' }, { role: 'zoomOut', label: 'Kiçilt' }, { role: 'resetZoom', label: 'Əsl ölçü' }, { role: 'togglefullscreen', label: 'Tam ekran' }] },
]));

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
