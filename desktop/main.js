/**
 * Electron Main Process
 * Desktop app entry point
 */

import { spawn } from 'child_process';
import { app, BrowserWindow, ipcMain, Menu, shell } from 'electron';
import Store from 'electron-store';
import path, { dirname } from 'path';
import { fileURLToPath } from 'url';

// ES module compatibility
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Initialize config store
const store = new Store();

let mainWindow = null;
let tray = null;
let serverProcess = null;
const serverPort = store.get('serverPort', 3000);

// Prevent multiple instances
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createMainWindow();
    
    // Only start server if not in development mode (concurrently handles it in dev)
    if (!process.env.ELECTRON_DEV_MODE) {
      startBackendServer();
    } else {
      console.log('Development mode: Server managed by concurrently');
    }
    
    setupIpcHandlers();
    
    // Try to create system tray (optional)
    try {
      createSystemTray();
    } catch (error) {
      console.log('System tray not available:', error.message);
    }
    
    // Auto-start on login
    if (store.get('autoStart', true)) {
      app.setLoginItemSettings({
        openAtLogin: true,
        openAsHidden: true
      });
    }
  });
}

/**
 * Create main application window
 */
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    show: false, // Don't show until ready
  });

  // Check if user is logged in
  const userToken = store.get('userToken');
  
  if (!userToken) {
    // Show setup wizard
    mainWindow.loadFile(path.join(__dirname, 'renderer', 'setup-wizard.html'));
  } else {
    // Show main dashboard
    mainWindow.loadFile(path.join(__dirname, 'renderer', 'dashboard.html'));
  }

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Minimize to tray instead of closing (only if tray exists)
  mainWindow.on('close', (event) => {
    if (!app.isQuitting && tray && store.get('minimizeToTray', false)) {
      event.preventDefault();
      mainWindow.hide();
      
      // Show notification on first minimize
      if (!store.get('minimizeNotificationShown')) {
        if (tray.displayBalloon) {
          tray.displayBalloon({
            title: 'CamSecure',
            content: 'App is running in the background. Click the tray icon to open.',
          });
        }
        store.set('minimizeNotificationShown', true);
      }
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

/**
 * Create system tray icon
 */
function createSystemTray() {
  // For now, skip system tray as icons are not set up yet
  // You can add icons to desktop/assets/ folder later
  console.log('System tray creation skipped (icons not configured)');
  return;
  
  /* Uncomment when you add icons to desktop/assets/
  const iconPath = path.join(__dirname, 'assets', 'tray-icon.png');
  tray = new Tray(iconPath);
  
  updateTrayMenu();
  
  tray.setToolTip('CamSecure - Camera Security System');
  
  tray.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.hide();
      } else {
        mainWindow.show();
      }
    }
  });
  */
}

/**
 * Update tray context menu
 */
function updateTrayMenu() {
  // Skip if tray doesn't exist
  if (!tray) {
    return;
  }
  
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open CamSecure',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
        } else {
          createMainWindow();
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Cameras',
      submenu: [
        { label: 'No cameras configured', enabled: false },
      ]
    },
    { type: 'separator' },
    {
      label: 'Open Dashboard',
      click: () => {
        shell.openExternal(`http://localhost:${serverPort}`);
      }
    },
    {
      label: 'Settings',
      click: () => {
        if (mainWindow) {
          mainWindow.loadFile(path.join(__dirname, 'renderer', 'settings.html'));
          mainWindow.show();
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Quit CamSecure',
      click: () => {
        app.isQuitting = true;
        app.quit();
      }
    }
  ]);
  
  tray.setContextMenu(contextMenu);
}

/**
 * Start Node.js backend server
 */
function startBackendServer() {
  // Check if server is already running
  const http = require('http');
  const checkServer = http.request({
    host: 'localhost',
    port: serverPort,
    path: '/api/health',
    method: 'GET',
    timeout: 1000
  }, (res) => {
    if (res.statusCode === 200) {
      console.log('Server already running on port', serverPort);
      return;
    }
  });
  
  checkServer.on('error', () => {
    // Server not running, start it
    const serverPath = path.join(__dirname, '..', 'server.js');
    
    serverProcess = spawn('node', [serverPath], {
      env: {
        ...process.env,
        PORT: serverPort,
        ELECTRON_MODE: 'true',
        USER_DATA_PATH: app.getPath('userData'),
      },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    serverProcess.stdout.on('data', (data) => {
      console.log(`[Server] ${data.toString()}`);
    });

    serverProcess.stderr.on('data', (data) => {
      console.error(`[Server Error] ${data.toString()}`);
    });

    serverProcess.on('close', (code) => {
      console.log(`Server process exited with code ${code}`);
      if (!app.isQuitting && code !== 0) {
        // Restart server on crash
        setTimeout(startBackendServer, 3000);
      }
    });
  });
  
  checkServer.end();
}

/**
 * Setup IPC handlers for renderer communication
 */
function setupIpcHandlers() {
  // Save user login
  ipcMain.handle('save-login', async (event, { token, user }) => {
    store.set('userToken', token);
    store.set('user', user);
    return { success: true };
  });

  // Get user data
  ipcMain.handle('get-user', async () => {
    return {
      token: store.get('userToken'),
      user: store.get('user'),
    };
  });

  // Logout
  ipcMain.handle('logout', async () => {
    store.delete('userToken');
    store.delete('user');
    return { success: true };
  });

  // Save camera config
  ipcMain.handle('save-camera', async (event, camera) => {
    const cameras = store.get('cameras', []);
    cameras.push(camera);
    store.set('cameras', cameras);
    updateTrayMenu();
    return { success: true };
  });

  // Get cameras
  ipcMain.handle('get-cameras', async () => {
    return store.get('cameras', []);
  });

  // Get app settings
  ipcMain.handle('get-settings', async () => {
    return {
      autoStart: store.get('autoStart', true),
      minimizeToTray: store.get('minimizeToTray', true),
      notifications: store.get('notifications', true),
      serverPort: store.get('serverPort', 3000),
    };
  });

  // Save settings
  ipcMain.handle('save-settings', async (event, settings) => {
    Object.keys(settings).forEach(key => {
      store.set(key, settings[key]);
    });
    
    // Update auto-start
    if ('autoStart' in settings) {
      app.setLoginItemSettings({
        openAtLogin: settings.autoStart,
        openAsHidden: true
      });
    }
    
    return { success: true };
  });

  // Open external URL
  ipcMain.handle('open-external', async (event, url) => {
    shell.openExternal(url);
  });

  // Get app version
  ipcMain.handle('get-version', async () => {
    return app.getVersion();
  });
}

// Quit app completely
app.on('window-all-closed', () => {
  // On macOS, keep app running
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createMainWindow();
  }
});

// Cleanup before quit
app.on('before-quit', () => {
  app.isQuitting = true;
  
  // Kill server process
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
  }
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
});

