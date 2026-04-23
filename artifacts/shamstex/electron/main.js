const { app, BrowserWindow, globalShortcut, Menu, Tray, screen, nativeImage } = require("electron");
const path = require("path");

let mainWindow = null;
let tray = null;

const BAR_HEIGHT = 72;

function createWindow() {
  const display = screen.getPrimaryDisplay();
  const { width: screenWidth } = display.workAreaSize;

  mainWindow = new BrowserWindow({
    width: screenWidth,
    height: BAR_HEIGHT,
    x: 0,
    y: 0,
    frame: false,
    transparent: false,
    resizable: true,
    movable: true,
    minimizable: true,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: false,
    alwaysOnTop: true,
    title: "شمس تكس",
    backgroundColor: "#0a0a0a",
    icon: path.join(__dirname, "icon.png"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Stay above full-screen apps too
  mainWindow.setAlwaysOnTop(true, "screen-saver");
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  const indexHtml = path.join(__dirname, "..", "dist", "public", "index.html");
  mainWindow.loadFile(indexHtml);

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function createTray() {
  const iconPath = path.join(__dirname, "icon.png");
  const trayIcon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  tray = new Tray(trayIcon);
  tray.setToolTip("شمس تكس");

  const contextMenu = Menu.buildFromTemplate([
    {
      label: "إظهار الشريط",
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        } else {
          createWindow();
        }
      },
    },
    {
      label: "إخفاء الشريط",
      click: () => mainWindow && mainWindow.hide(),
    },
    { type: "separator" },
    {
      label: "تثبيت فوق كل البرامج",
      type: "checkbox",
      checked: true,
      click: (item) => {
        if (mainWindow) mainWindow.setAlwaysOnTop(item.checked, "screen-saver");
      },
    },
    { type: "separator" },
    {
      label: "خروج",
      click: () => {
        app.isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(contextMenu);

  tray.on("click", () => {
    if (!mainWindow) {
      createWindow();
      return;
    }
    if (mainWindow.isVisible()) mainWindow.hide();
    else {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

app.whenReady().then(() => {
  createWindow();
  try {
    createTray();
  } catch (e) {
    console.error("Tray failed:", e);
  }

  // Toggle show/hide with Ctrl+Shift+S
  globalShortcut.register("CommandOrControl+Shift+S", () => {
    if (!mainWindow) return;
    if (mainWindow.isVisible()) mainWindow.hide();
    else {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  // Quit shortcut Ctrl+Q
  globalShortcut.register("CommandOrControl+Q", () => {
    app.isQuitting = true;
    app.quit();
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  // Keep app alive in tray; user must explicitly quit
  if (process.platform !== "darwin" && app.isQuitting) {
    app.quit();
  }
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});
