/**
 * Electron Preload Script
 * Security bridge between renderer and main process
 */

const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process
// to use IPC without exposing entire IPC module
contextBridge.exposeInMainWorld('electronAPI', {
  // User authentication
  saveLogin: (data) => ipcRenderer.invoke('save-login', data),
  getUser: () => ipcRenderer.invoke('get-user'),
  logout: () => ipcRenderer.invoke('logout'),
  
  // Camera management
  saveCamera: (camera) => ipcRenderer.invoke('save-camera', camera),
  getCameras: () => ipcRenderer.invoke('get-cameras'),
  
  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  
  // Navigation
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  
  // App info
  getVersion: () => ipcRenderer.invoke('get-version'),
  
  // Setup completion
  finishSetup: () => ipcRenderer.send('finish-setup'),
});

