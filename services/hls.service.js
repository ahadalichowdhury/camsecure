/**
 * HLS Streaming Service
 * Converts RTSP stream to HLS format for live streaming
 */

import { spawn } from 'child_process';
import fs from 'fs-extra';
import path from 'path';
import config from '../config/index.js';
import { logError, logInfo } from '../utils/logger.js';

// Active HLS streaming sessions
const activeStreams = new Map();

/**
 * Start HLS streaming from RTSP source
 * @param {string} rtspUrl - RTSP stream URL
 * @param {string} streamKey - Unique stream identifier
 * @returns {Promise<Object>} Stream session info
 */
export async function startHLSStream(rtspUrl = null, streamKey = 'live') {
  const streamUrl = rtspUrl || config.rtsp.url;
  
  if (activeStreams.has(streamKey)) {
    throw new Error(`Stream '${streamKey}' is already active`);
  }

  try {
    // Ensure HLS output directory exists
    const hlsDir = path.join(config.paths.hls, streamKey);
    await fs.ensureDir(hlsDir);

    const playlistPath = path.join(hlsDir, 'stream.m3u8');
    const segmentPattern = path.join(hlsDir, 'segment%03d.ts');

    logInfo(`🎬 Starting HLS stream: ${streamKey}`);
    logInfo(`📡 RTSP source: ${streamUrl}`);
    logInfo(`📂 HLS output: ${hlsDir}`);

    // FFmpeg command for HLS streaming
    const ffmpegArgs = [
      // Input options
      '-rtsp_transport', 'tcp',
      '-i', streamUrl,
      
      // Video encoding options
      '-c:v', 'libx264',          // H.264 codec
      '-preset', 'veryfast',       // Fast encoding
      '-tune', 'zerolatency',      // Low latency
      '-b:v', '2000k',             // Video bitrate
      '-maxrate', '2000k',
      '-bufsize', '4000k',
      '-g', '60',                  // GOP size
      '-keyint_min', '60',
      
      // Audio encoding options
      '-c:a', 'aac',
      '-b:a', '128k',
      '-ac', '2',
      
      // HLS options
      '-f', 'hls',
      '-hls_time', '2',            // 2 second segments
      '-hls_list_size', '10',      // Keep last 10 segments
      '-hls_flags', 'delete_segments+append_list',
      '-hls_segment_filename', segmentPattern,
      
      // Output
      playlistPath
    ];

    // Spawn FFmpeg process
    const ffmpegProcess = spawn('ffmpeg', ffmpegArgs);

    const session = {
      streamKey,
      rtspUrl: streamUrl,
      playlistPath,
      hlsDir,
      process: ffmpegProcess,
      startTime: new Date(),
      status: 'starting',
      error: null,
    };

    // Handle FFmpeg stdout
    ffmpegProcess.stdout.on('data', (data) => {
      // FFmpeg outputs to stderr, but keep this for completeness
    });

    // Handle FFmpeg stderr (where FFmpeg outputs logs)
    ffmpegProcess.stderr.on('data', (data) => {
      const output = data.toString();
      
      // Check if stream is ready
      if (output.includes('Opening') || output.includes('Stream')) {
        if (session.status === 'starting') {
          session.status = 'streaming';
          logInfo(`✅ HLS stream '${streamKey}' is now live`);
        }
      }
      
      // Log errors
      if (output.includes('error') || output.includes('Error')) {
        logError('FFmpeg HLS', new Error(output));
      }
    });

    // Handle process exit
    ffmpegProcess.on('close', (code) => {
      if (code !== 0 && code !== null) {
        logError('FFmpeg HLS', new Error(`Process exited with code ${code}`));
        session.status = 'error';
        session.error = `FFmpeg exited with code ${code}`;
      } else {
        logInfo(`⏹️  HLS stream '${streamKey}' stopped`);
        session.status = 'stopped';
      }
      
      activeStreams.delete(streamKey);
    });

    // Handle errors
    ffmpegProcess.on('error', (error) => {
      logError('FFmpeg HLS spawn', error);
      session.status = 'error';
      session.error = error.message;
      activeStreams.delete(streamKey);
    });

    activeStreams.set(streamKey, session);

    return {
      success: true,
      streamKey,
      playlistUrl: `/hls/${streamKey}/stream.m3u8`,
      rtspUrl: streamUrl,
      status: 'starting',
    };
  } catch (error) {
    logError('startHLSStream', error);
    throw error;
  }
}

/**
 * Stop HLS streaming
 * @param {string} streamKey - Stream identifier
 * @returns {Promise<Object>} Stop result
 */
export async function stopHLSStream(streamKey = 'live') {
  const session = activeStreams.get(streamKey);

  if (!session) {
    throw new Error(`Stream '${streamKey}' is not active`);
  }

  try {
    if (session.process) {
      session.process.kill('SIGTERM');
      logInfo(`⏹️  Stopping HLS stream: ${streamKey}`);
    }

    // Clean up HLS files
    setTimeout(async () => {
      try {
        await fs.remove(session.hlsDir);
        logInfo(`🧹 Cleaned up HLS files for stream: ${streamKey}`);
      } catch (error) {
        logError('HLS cleanup', error);
      }
    }, 5000); // Wait 5 seconds before cleanup

    activeStreams.delete(streamKey);

    return {
      success: true,
      message: `Stream '${streamKey}' stopped successfully`,
    };
  } catch (error) {
    logError('stopHLSStream', error);
    throw error;
  }
}

/**
 * Get status of HLS streams
 * @param {string} streamKey - Optional specific stream key
 * @returns {Object|Array} Stream status
 */
export function getStreamStatus(streamKey = null) {
  if (streamKey) {
    const session = activeStreams.get(streamKey);
    if (!session) {
      return { active: false, streamKey };
    }

    return {
      active: true,
      streamKey: session.streamKey,
      status: session.status,
      rtspUrl: session.rtspUrl,
      playlistUrl: `/hls/${session.streamKey}/stream.m3u8`,
      startTime: session.startTime,
      uptime: Math.floor((Date.now() - session.startTime) / 1000),
      error: session.error,
    };
  }

  // Return all streams
  const streams = [];
  for (const [key, session] of activeStreams.entries()) {
    streams.push({
      streamKey: key,
      status: session.status,
      playlistUrl: `/hls/${key}/stream.m3u8`,
      startTime: session.startTime,
      uptime: Math.floor((Date.now() - session.startTime) / 1000),
    });
  }

  return {
    active: streams.length > 0,
    count: streams.length,
    streams,
  };
}

/**
 * Stop all active HLS streams
 * @returns {Promise<number>} Number of streams stopped
 */
export async function stopAllStreams() {
  let count = 0;
  const streamKeys = Array.from(activeStreams.keys());

  for (const key of streamKeys) {
    try {
      await stopHLSStream(key);
      count++;
    } catch (error) {
      logError(`Stop stream ${key}`, error);
    }
  }

  return count;
}

/**
 * Check if streaming is active
 * @param {string} streamKey - Stream identifier
 * @returns {boolean}
 */
export function isStreaming(streamKey = 'live') {
  return activeStreams.has(streamKey);
}

export default {
  startHLSStream,
  stopHLSStream,
  getStreamStatus,
  stopAllStreams,
  isStreaming,
};

