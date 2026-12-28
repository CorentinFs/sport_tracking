const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sportTracking', {
    updates: {
        getInfo: () => ipcRenderer.invoke('updates:info'),
        check: () => ipcRenderer.invoke('updates:check'),
        download: () => ipcRenderer.invoke('updates:download'),
        install: () => ipcRenderer.invoke('updates:install'),
        onStatus(listener) {
            const handler = (_event, status) => listener(status);
            ipcRenderer.on('updates:status', handler);
            return () => ipcRenderer.removeListener('updates:status', handler);
        },
    },
});
