// Kompüter proqramı (Windows / macOS / Linux) — Electron
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1320, height: 860, minWidth: 380, minHeight: 600,
    title: 'Şkaf Cızım', backgroundColor: '#ffffff',
    icon: path.join(__dirname, '..', 'www', 'icons', 'icon-512.png'),
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  win.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}

Menu.setApplicationMenu(Menu.buildFromTemplate([
  { label: 'Fayl', submenu: [{ role: 'reload', label: 'Yenilə' }, { role: 'toggleDevTools', label: 'Tərtibatçı alətləri' }, { type: 'separator' }, { role: 'quit', label: 'Çıxış' }] },
  { label: 'Redaktə', submenu: [{ role: 'undo', label: 'Geri' }, { role: 'redo', label: 'İrəli' }, { type: 'separator' }, { role: 'cut', label: 'Kəs' }, { role: 'copy', label: 'Kopyala' }, { role: 'paste', label: 'Yapışdır' }, { role: 'selectAll', label: 'Hamısını seç' }] },
  { label: 'Görünüş', submenu: [{ role: 'zoomIn', label: 'Böyüt' }, { role: 'zoomOut', label: 'Kiçilt' }, { role: 'resetZoom', label: 'Əsl ölçü' }, { role: 'togglefullscreen', label: 'Tam ekran' }] },
]));

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
