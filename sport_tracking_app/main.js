// main.js
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const kill = require('tree-kill');
const { autoUpdater } = require('electron-updater');

autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = false;
let updateDownloaded = false;

// Error Handling
process.on('uncaughtException', (error) => {
    console.error('Unexpected error: ', error);
});

function createWindow() {
    const win = new BrowserWindow({
        width: 800,
        height: 600,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            enableRemoteModule: false,
        }
    });
    if (app.isPackaged) {
        win.loadFile(path.join(__dirname, 'dist', 'sport_tracking_app', 'browser', 'index.html'));
    } else {
        win.loadURL('http://localhost:4200');
    }
}

// App Lifecycle
let backendProcess;
let backendShutdownRequested = false;

function sendUpdateStatus(status) {
    for (const win of BrowserWindow.getAllWindows()) {
        win.webContents.send('updates:status', status);
    }
}

function stopBackend() {
    return new Promise((resolve, reject) => {
        const processToStop = backendProcess;
        if (!processToStop || !processToStop.pid ||
            processToStop.exitCode !== null || processToStop.signalCode !== null) {
            backendProcess = undefined;
            resolve();
            return;
        }

        let settled = false;
        const onClosed = () => {
            settled = true;
            if (backendProcess === processToStop) backendProcess = undefined;
            resolve();
        };

        processToStop.once('close', onClosed);
        kill(processToStop.pid, (error) => {
            if (!error || settled) return;
            settled = true;
            processToStop.removeListener('close', onClosed);
            reject(error);
        });
    });
}

autoUpdater.on('checking-for-update', () => {
    sendUpdateStatus({ phase: 'checking' });
});
autoUpdater.on('update-available', (info) => {
    sendUpdateStatus({ phase: 'available', version: info.version });
});
autoUpdater.on('update-not-available', () => {
    sendUpdateStatus({ phase: 'up-to-date' });
});
autoUpdater.on('download-progress', (progress) => {
    sendUpdateStatus({ phase: 'downloading', percent: progress.percent });
});
autoUpdater.on('update-downloaded', (info) => {
    updateDownloaded = true;
    sendUpdateStatus({ phase: 'downloaded', version: info.version });
});
autoUpdater.on('error', (error) => {
    console.error('Update error:', error);
    sendUpdateStatus({ phase: 'error', message: error.message });
});

ipcMain.handle('updates:info', () => ({
    version: app.getVersion(),
    packaged: app.isPackaged,
}));

ipcMain.handle('updates:check', async () => {
    if (!app.isPackaged) {
        throw new Error('Les mises à jour ne sont disponibles que dans la version installée.');
    }
    await autoUpdater.checkForUpdates();
});

ipcMain.handle('updates:download', async () => {
    if (!app.isPackaged) {
        throw new Error('Les mises à jour ne sont disponibles que dans la version installée.');
    }
    await autoUpdater.downloadUpdate();
});

ipcMain.handle('updates:install', async () => {
    if (!app.isPackaged) {
        throw new Error('Les mises à jour ne sont disponibles que dans la version installée.');
    }
    if (!updateDownloaded) {
        throw new Error('Aucune mise à jour téléchargée à installer.');
    }
    await stopBackend();
    autoUpdater.quitAndInstall(false, true);
});

app.whenReady().then(() => {
    const jarPath = app.isPackaged
        ? path.join(process.resourcesPath, 'backend', 'tracking-1.0.0-SNAPSHOT.jar')
        : path.join(__dirname, 'src', 'target', 'tracking-1.0.0-SNAPSHOT.jar');

    backendProcess = spawn('java', ['-jar', jarPath]);
    backendProcess.on('error', (error) => {
        console.error('Failed to start backend:', error);
    });

    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', (event) => {
    if (!backendProcess) {
        return;
    }

    event.preventDefault();
    if (backendShutdownRequested) return;

    backendShutdownRequested = true;
    stopBackend().then(() => {
        app.quit();
    }).catch((error) => {
        backendShutdownRequested = false;
        console.error('Failed to stop backend:', error);
    });
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
});