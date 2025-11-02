/**
 * Streaming Controller
 * Handles HLS live streaming operations
 */

import * as hlsService from '../services/hls.service.js';
import * as ngrokService from '../services/ngrok.service.js';
import { logError } from '../utils/logger.js';

/**
 * Start HLS live stream
 * @route POST /api/stream/start
 */
export async function startLiveStream(req, res, next) {
  try {
    const { rtspUrl, streamKey } = req.body;
    const key = streamKey || 'live';

    // Check if already streaming
    if (hlsService.isStreaming(key)) {
      return res.status(400).json({
        success: false,
        message: `Stream '${key}' is already active`,
      });
    }

    // Start HLS streaming
    const result = await hlsService.startHLSStream(rtspUrl, key);

    // Get public URL if ngrok is active
    const publicUrl = ngrokService.getPublicUrl();
    if (publicUrl) {
      result.publicPlaylistUrl = `${publicUrl}${result.playlistUrl}`;
      result.publicPlayerUrl = `${publicUrl}/player.html?stream=${key}`;
    }

    res.status(200).json({
      success: true,
      message: 'Live stream started successfully',
      data: result,
    });
  } catch (error) {
    logError('startLiveStream', error);
    next(error);
  }
}

/**
 * Stop HLS live stream
 * @route POST /api/stream/stop
 */
export async function stopLiveStream(req, res, next) {
  try {
    const { streamKey } = req.body;
    const key = streamKey || 'live';

    const result = await hlsService.stopHLSStream(key);

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    logError('stopLiveStream', error);
    next(error);
  }
}

/**
 * Get streaming status
 * @route GET /api/stream/status/:streamKey?
 */
export async function getLiveStreamStatus(req, res, next) {
  try {
    const { streamKey } = req.params;
    const status = hlsService.getStreamStatus(streamKey);

    // Add public URLs if ngrok is active
    const publicUrl = ngrokService.getPublicUrl();
    if (publicUrl && status.active) {
      if (status.streams) {
        // Multiple streams
        status.streams = status.streams.map(stream => ({
          ...stream,
          publicPlaylistUrl: `${publicUrl}${stream.playlistUrl}`,
          publicPlayerUrl: `${publicUrl}/player.html?stream=${stream.streamKey}`,
        }));
      } else if (status.playlistUrl) {
        // Single stream
        status.publicPlaylistUrl = `${publicUrl}${status.playlistUrl}`;
        status.publicPlayerUrl = `${publicUrl}/player.html?stream=${status.streamKey}`;
      }
    }

    res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error) {
    logError('getLiveStreamStatus', error);
    next(error);
  }
}

/**
 * Get ngrok tunnel status
 * @route GET /api/tunnel/status
 */
export async function getTunnelStatus(req, res, next) {
  try {
    const status = ngrokService.getTunnelStatus();

    res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error) {
    logError('getTunnelStatus', error);
    next(error);
  }
}

export default {
  startLiveStream,
  stopLiveStream,
  getLiveStreamStatus,
  getTunnelStatus,
};

