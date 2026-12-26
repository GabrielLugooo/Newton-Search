
const { app, BrowserWindow } = require('electron');
require('./server/server.js');

function createWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 900,
    minHeight: 650,
    title: 'Newton',
    autoHideMenuBar: true,
    backgroundColor: '#202124',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webviewTag: true // Habilita las sesiones web con email en vista dividida
    }
  });

  setTimeout(() => {
    win.loadURL('http://localhost:3000');
  }, 500);
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});