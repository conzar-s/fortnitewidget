const { app, BrowserWindow, ipcMain, Menu, nativeImage, net, screen, Tray } = require('electron');
const path = require('node:path');
const { readInitialEvent, refreshEvent } = require('./event-cache');

const width = 580;
const height = 318;
const iconPath = path.join(__dirname, 'assets', 'icon.ico');
let widget;
let tray;
let eventData;

function showWidget() {
  widget?.show();
}

async function start() {
  const cacheFile = path.join(app.getPath('userData'), 'event-cache', 'snapshot.json');
  eventData = await readInitialEvent(cacheFile).catch((error) => {
    console.warn('Bundled event unavailable:', error.message);
    return null;
  });

  const workArea = screen.getPrimaryDisplay().workArea;
  widget = new BrowserWindow({
    width,
    height,
    x: workArea.x + Math.max(0, workArea.width - width - 24),
    y: workArea.y + Math.min(24, Math.max(0, workArea.height - height)),
    name: 'countdown-widget',
    icon: iconPath,
    windowStatePersistence: true,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    maximizable: false,
    skipTaskbar: true,
    show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  widget.setSize(width, height);
  widget.webContents.on('will-navigate', (event) => event.preventDefault());
  widget.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  ipcMain.handle('event:get', () => eventData);
  widget.once('ready-to-show', () => widget.showInactive());

  tray = new Tray(nativeImage.createFromPath(iconPath));
  tray.setToolTip('Fortnite Countdown');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Show widget', click: showWidget },
    { label: 'Hide widget', click: () => widget.hide() },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]));
  tray.on('click', () => widget.isVisible() ? widget.hide() : showWidget());
  widget.on('close', (event) => {
    event.preventDefault();
    widget.hide();
  });
  app.on('before-quit', () => widget.removeAllListeners('close'));

  await widget.loadFile('widget.html');

  async function refresh() {
    try {
      eventData = await refreshEvent(cacheFile, net.fetch);
      if (!widget.isDestroyed()) widget.webContents.send('event:updated', eventData);
    } catch (error) {
      console.warn('Event refresh failed:', error.message);
    } finally {
      setTimeout(refresh, 5 * 60 * 1000).unref();
    }
  }
  void refresh();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', showWidget);
  app.on('activate', showWidget);
  app.whenReady().then(start).catch((error) => {
    console.error(error);
    app.quit();
  });
}
