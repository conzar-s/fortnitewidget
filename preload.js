const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('eventWidget', {
  getEvent: () => ipcRenderer.invoke('event:get'),
  onUpdate: (callback) => {
    ipcRenderer.on('event:updated', (_event, data) => callback(data));
  },
});
