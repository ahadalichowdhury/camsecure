/**
 * FFmpeg Service
 * Handles RTSP stream recording using FFmpeg
 */

import ffmpeg from 'fluent-ffmpeg';
import path from 'path';
import config from '../config/index.js';
import { generateRecordingFilename } from '../utils/file-manager.js';
import { logError, logInfo, logStreamStart, logStreamStop } from '../utils/logger.js';
import { encryptFile, isEncryptionEnabled } from './encryption.service.js';

// Active recording sessions
const activeRecordings = new Map();

/**
 * Start recording RTSP stream
 * @param {string} rtspUrl - RTSP stream URL (optional, uses config default)
 * @param {number} duration - Recording duration in minutes (optional, uses config default)
 * @returns {Promise<Object>} Recording session info
 */
export async function startRecording(rtspUrl = null, duration = null) {
  const streamUrl = rtspUrl || config.rtsp.url;
  const recordingDuration = duration || config.rtsp.recordingDuration;
  
  if (activeRecordings.has(streamUrl)) {
    throw new Error('Recording already in progress for this stream');
  }

  try {
    const outputPath = generateRecordingFilename('mp4');
    const sessionId = Date.now().toString();

    logStreamStart(streamUrl);
    logInfo(`📹 Recording will save to: ${path.basename(outputPath)}`);
    logInfo(`⏱️  Recording duration: ${recordingDuration} minutes`);

    const session = {
      id: sessionId,
      rtspUrl: streamUrl,
      outputPath,
      startTime: new Date(),
      duration: recordingDuration,
      status: 'recording',
      process: null,
    };

    // Create FFmpeg command
    const command = ffmpeg(streamUrl)
      .inputOptions([
        '-rtsp_transport tcp',  // Use TCP for reliability
        '-use_wallclock_as_timestamps 1',
        '-fflags +genpts'
      ])
      .outputOptions([
        '-c:v copy',  // Copy video codec (no re-encoding for performance)
        '-c:a aac',   // Audio codec
        '-f mp4',     // Output format
        `-t ${recordingDuration * 60}`, // Duration in seconds
      ])
      .output(outputPath)
      .on('start', (commandLine) => {
        logInfo(`🎬 FFmpeg started: ${commandLine}`);
      })
      .on('progress', (progress) => {
        if (progress.percent) {
          logInfo(`📊 Recording progress: ${progress.percent.toFixed(1)}%`);
        }
      })
      .on('end', async () => {
        logStreamStop(path.basename(outputPath));
        session.status = 'completed';
        session.endTime = new Date();

        // Encrypt file if enabled
        if (isEncryptionEnabled()) {
          try {
            const encryptedPath = await encryptFile(outputPath);
            session.outputPath = encryptedPath;
            session.encrypted = true;
          } catch (error) {
            logError('File encryption', error);
          }
        }

        activeRecordings.delete(streamUrl);
      })
      .on('error', (err) => {
        if (!err.message.includes('SIGKILL')) {
          logError('FFmpeg recording', err);
        }
        session.status = 'error';
        session.error = err.message;
        activeRecordings.delete(streamUrl);
      });

    // Start recording
    command.run();
    session.process = command;

    activeRecordings.set(streamUrl, session);

    return {
      success: true,
      sessionId: session.id,
      outputPath: path.basename(outputPath),
      duration: recordingDuration,
      rtspUrl: streamUrl,
    };
  } catch (error) {
    logError('startRecording', error);
    throw error;
  }
}

/**
 * Stop active recording
 * @param {string} rtspUrl - RTSP stream URL (optional, stops all if not provided)
 * @returns {Promise<Object>} Stop result
 */
export async function stopRecording(rtspUrl = null) {
  try {
    const targetUrl = rtspUrl || config.rtsp.url;
    const session = activeRecordings.get(targetUrl);

    if (!session) {
      throw new Error('No active recording found for this stream');
    }

    if (session.process) {
      // Send SIGKILL to stop FFmpeg process
      session.process.kill('SIGKILL');
      logInfo(`⏹️  Stopping recording: ${path.basename(session.outputPath)}`);
    }

    session.status = 'stopped';
    session.endTime = new Date();
    activeRecordings.delete(targetUrl);

    return {
      success: true,
      message: 'Recording stopped successfully',
      outputPath: path.basename(session.outputPath),
      duration: Math.round((session.endTime - session.startTime) / 1000 / 60),
    };
  } catch (error) {
    logError('stopRecording', error);
    throw error;
  }
}

/**
 * Stop all active recordings
 * @returns {Promise<Array>} Results for all stopped recordings
 */
export async function stopAllRecordings() {
  const results = [];
  
  for (const [url, session] of activeRecordings.entries()) {
    try {
      const result = await stopRecording(url);
      results.push(result);
    } catch (error) {
      results.push({ success: false, url, error: error.message });
    }
  }
  
  return results;
}

/**
 * Get status of active recordings
 * @returns {Array} Active recording sessions
 */
export function getActiveRecordings() {
  const recordings = [];
  
  for (const [url, session] of activeRecordings.entries()) {
    recordings.push({
      sessionId: session.id,
      rtspUrl: url,
      outputPath: path.basename(session.outputPath),
      startTime: session.startTime,
      duration: session.duration,
      status: session.status,
      elapsedMinutes: Math.round((Date.now() - session.startTime) / 1000 / 60),
    });
  }
  
  return recordings;
}

/**
 * Check if recording is active
 * @param {string} rtspUrl - RTSP stream URL (optional)
 * @returns {boolean}
 */
export function isRecording(rtspUrl = null) {
  const targetUrl = rtspUrl || config.rtsp.url;
  return activeRecordings.has(targetUrl);
}

export default {
  startRecording,
  stopRecording,
  stopAllRecordings,
  getActiveRecordings,
  isRecording,
};

