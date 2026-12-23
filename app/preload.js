const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('shahApp', { full: () => ipcRenderer.send('full'), quit: () => ipcRenderer.send('quit'), restart: () => ipcRenderer.send('restart'), onUpdate: f => ipcRenderer.on('updated', () => f()) });
