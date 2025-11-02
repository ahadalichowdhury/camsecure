/**
 * File Manager Utility
 * Handles file operations including listing, deletion, and size calculations
 */

import fs from 'fs-extra';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import config from '../config/index.js';
import { logError, logInfo, logWarn } from './logger.js';

// Track if directory has been initialized
let directoryInitialized = false;

/**
 * Ensure recordings directory exists
 */
export async function ensureRecordingsDir() {
  try {
    await fs.ensureDir(config.paths.recordings);
    
    // Only log once on first initialization
    if (!directoryInitialized) {
      logInfo(`📁 Recordings directory ready: ${config.paths.recordings}`);
      directoryInitialized = true;
    }
  } catch (error) {
    logError('ensureRecordingsDir', error);
    throw error;
  }
}

/**
 * Generate unique filename for recording
 * @param {string} extension - File extension (default: mp4)
 * @returns {string} Full file path
 */
export function generateRecordingFilename(extension = 'mp4') {
  const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
  const uniqueId = uuidv4().split('-')[0];
  const filename = `recording_${timestamp}_${uniqueId}.${extension}`;
  return path.join(config.paths.recordings, filename);
}

/**
 * List all recording files
 * @returns {Promise<Array>} Array of recording file objects
 */
export async function listRecordings() {
  try {
    await ensureRecordingsDir();
    const files = await fs.readdir(config.paths.recordings);
    
    const recordings = await Promise.all(
      files
        .filter(file => ['.mp4', '.avi', '.mkv'].includes(path.extname(file).toLowerCase()))
        .map(async (file) => {
          const filepath = path.join(config.paths.recordings, file);
          const stats = await fs.stat(filepath);
          
          return {
            id: path.parse(file).name,
            filename: file,
            filepath: filepath,
            size: stats.size,
            sizeInMB: (stats.size / (1024 * 1024)).toFixed(2),
            created: stats.birthtime,
            modified: stats.mtime,
          };
        })
    );
    
    // Sort by creation date (newest first)
    return recordings.sort((a, b) => b.created - a.created);
  } catch (error) {
    logError('listRecordings', error);
    return [];
  }
}

/**
 * Get recording by filename
 * @param {string} filename - Filename or ID
 * @returns {Promise<Object|null>} Recording object or null
 */
export async function getRecordingByFilename(filename) {
  try {
    const recordings = await listRecordings();
    return recordings.find(r => r.id === filename || r.filename === filename) || null;
  } catch (error) {
    logError('getRecordingByFilename', error);
    return null;
  }
}

/**
 * Delete a recording file
 * @param {string} filename - Filename to delete
 * @returns {Promise<boolean>} Success status
 */
export async function deleteRecording(filename) {
  try {
    const filepath = path.join(config.paths.recordings, filename);
    
    if (await fs.pathExists(filepath)) {
      await fs.remove(filepath);
      logInfo(`🗑️  Deleted recording: ${filename}`);
      return true;
    }
    
    logWarn(`File not found for deletion: ${filename}`);
    return false;
  } catch (error) {
    logError('deleteRecording', error);
    return false;
  }
}

/**
 * Calculate total size of all recordings
 * @returns {Promise<Object>} Size information
 */
export async function calculateTotalSize() {
  try {
    const recordings = await listRecordings();
    const totalBytes = recordings.reduce((sum, rec) => sum + rec.size, 0);
    
    return {
      bytes: totalBytes,
      mb: (totalBytes / (1024 * 1024)).toFixed(2),
      gb: (totalBytes / (1024 * 1024 * 1024)).toFixed(2),
      fileCount: recordings.length,
    };
  } catch (error) {
    logError('calculateTotalSize', error);
    return { bytes: 0, mb: 0, gb: 0, fileCount: 0 };
  }
}

/**
 * Clean up old recordings when storage is full
 * @returns {Promise<number>} Number of files deleted
 */
export async function cleanupOldRecordings() {
  try {
    const sizeInfo = await calculateTotalSize();
    const maxBytes = config.storage.maxStorageGB * 1024 * 1024 * 1024;
    
    if (sizeInfo.bytes <= maxBytes) {
      logInfo(`💾 Storage usage: ${sizeInfo.gb}GB / ${config.storage.maxStorageGB}GB (OK)`);
      return 0;
    }
    
    logWarn(`Storage limit exceeded: ${sizeInfo.gb}GB / ${config.storage.maxStorageGB}GB`);
    
    if (!config.storage.deleteOldestOnFull) {
      logWarn('Auto-deletion is disabled. Please manually delete old recordings.');
      return 0;
    }
    
    // Get all recordings sorted by oldest first
    const recordings = await listRecordings();
    recordings.sort((a, b) => a.created - b.created);
    
    let deletedCount = 0;
    let currentSize = sizeInfo.bytes;
    
    // Delete oldest files until we're under the limit
    for (const recording of recordings) {
      if (currentSize <= maxBytes) break;
      
      const deleted = await deleteRecording(recording.filename);
      if (deleted) {
        deletedCount++;
        currentSize -= recording.size;
      }
    }
    
    logInfo(`🧹 Cleaned up ${deletedCount} old recording(s)`);
    return deletedCount;
  } catch (error) {
    logError('cleanupOldRecordings', error);
    return 0;
  }
}

/**
 * Get file stats
 * @param {string} filepath - Path to file
 * @returns {Promise<Object|null>} File stats or null
 */
export async function getFileStats(filepath) {
  try {
    if (await fs.pathExists(filepath)) {
      return await fs.stat(filepath);
    }
    return null;
  } catch (error) {
    logError('getFileStats', error);
    return null;
  }
}

export default {
  ensureRecordingsDir,
  generateRecordingFilename,
  listRecordings,
  getRecordingByFilename,
  deleteRecording,
  calculateTotalSize,
  cleanupOldRecordings,
  getFileStats,
};

