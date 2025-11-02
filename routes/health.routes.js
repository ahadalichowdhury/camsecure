/**
 * Health Routes
 * Defines health check and system status routes
 */

import express from 'express';
import os from 'os';
import * as fileManager from '../utils/file-manager.js';
import * as ffmpegService from '../services/ffmpeg.service.js';

const router = express.Router();

/**
 * @route   GET /api/health
 * @desc    Health check endpoint
 * @access  Public
 */
router.get('/health', async (req, res) => {
  try {
    const uptime = process.uptime();
    const memoryUsage = process.memoryUsage();
    const storageInfo = await fileManager.calculateTotalSize();
    const activeRecordings = ffmpegService.getActiveRecordings();

    res.status(200).json({
      success: true,
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: {
        seconds: Math.floor(uptime),
        formatted: formatUptime(uptime),
      },
      system: {
        platform: os.platform(),
        arch: os.arch(),
        nodeVersion: process.version,
        cpus: os.cpus().length,
        totalMemory: `${(os.totalmem() / (1024 ** 3)).toFixed(2)} GB`,
        freeMemory: `${(os.freemem() / (1024 ** 3)).toFixed(2)} GB`,
      },
      process: {
        pid: process.pid,
        memory: {
          rss: `${(memoryUsage.rss / (1024 ** 2)).toFixed(2)} MB`,
          heapUsed: `${(memoryUsage.heapUsed / (1024 ** 2)).toFixed(2)} MB`,
          heapTotal: `${(memoryUsage.heapTotal / (1024 ** 2)).toFixed(2)} MB`,
        },
      },
      recordings: {
        active: activeRecordings.length,
        totalFiles: storageInfo.fileCount,
        totalSize: `${storageInfo.gb} GB`,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      status: 'unhealthy',
      message: error.message,
    });
  }
});

/**
 * Format uptime in human-readable format
 * @param {number} seconds - Uptime in seconds
 * @returns {string} Formatted uptime
 */
function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);

  return parts.join(' ');
}

export default router;

