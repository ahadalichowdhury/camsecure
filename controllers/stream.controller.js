/**
 * Stream Controller
 * Handles RTSP stream recording operations
 */

import config from '../config/index.js';
import * as ffmpegService from '../services/ffmpeg.service.js';
import { uploadToCloud } from '../services/storage/storage.factory.js';
import * as fileManager from '../utils/file-manager.js';
import { logError, logInfo } from '../utils/logger.js';

/**
 * Start RTSP stream recording
 * @route POST /api/start-stream
 */
export async function startStream(req, res, next) {
  try {
    const { rtspUrl, duration } = req.body;

    // Check if already recording
    if (ffmpegService.isRecording(rtspUrl)) {
      return res.status(400).json({
        success: false,
        message: 'Recording already in progress for this stream',
      });
    }

    // Ensure recordings directory exists
    await fileManager.ensureRecordingsDir();

    // Start recording
    const result = await ffmpegService.startRecording(rtspUrl, duration);

    // Schedule auto-upload if enabled
    if (config.upload.auto) {
      scheduleAutoUpload(result.outputPath, config.upload.delaySeconds);
    }

    res.status(200).json({
      success: true,
      message: 'Recording started successfully',
      data: result,
    });
  } catch (error) {
    logError('startStream', error);
    next(error);
  }
}

/**
 * Stop RTSP stream recording
 * @route POST /api/stop-stream
 */
export async function stopStream(req, res, next) {
  try {
    const { rtspUrl } = req.body;

    const result = await ffmpegService.stopRecording(rtspUrl);

    res.status(200).json({
      success: true,
      message: 'Recording stopped successfully',
      data: result,
    });
  } catch (error) {
    logError('stopStream', error);
    next(error);
  }
}

/**
 * Get active recording status
 * @route GET /api/stream/status
 */
export async function getStreamStatus(req, res, next) {
  try {
    const activeRecordings = ffmpegService.getActiveRecordings();

    res.status(200).json({
      success: true,
      data: {
        activeRecordings,
        isRecording: activeRecordings.length > 0,
        count: activeRecordings.length,
      },
    });
  } catch (error) {
    logError('getStreamStatus', error);
    next(error);
  }
}

/**
 * Schedule auto-upload after recording completes
 * @param {string} filename - Filename to upload
 * @param {number} delaySeconds - Delay before upload
 */
function scheduleAutoUpload(filename, delaySeconds) {
  setTimeout(async () => {
    try {
      const recording = await fileManager.getRecordingByFilename(filename);
      if (recording) {
        logInfo(`⏰ Auto-upload scheduled for: ${filename}`);
        await uploadToCloud(recording.filepath, recording.filename);
        
        // Check storage and cleanup if needed
        await fileManager.cleanupOldRecordings();
      }
    } catch (error) {
      logError('Auto-upload', error);
    }
  }, delaySeconds * 1000);
}

export default {
  startStream,
  stopStream,
  getStreamStatus,
};

