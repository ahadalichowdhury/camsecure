/**
 * Streaming Routes
 * Defines routes for HLS live streaming
 */

import express from 'express';
import * as streamingController from '../controllers/streaming.controller.js';
import { asyncHandler } from '../middleware/error-handler.js';

const router = express.Router();

/**
 * @route   POST /api/stream/start
 * @desc    Start HLS live streaming
 * @access  Public
 * @body    { rtspUrl?: string, streamKey?: string }
 */
router.post(
  '/stream/start',
  asyncHandler(streamingController.startLiveStream)
);

/**
 * @route   POST /api/stream/stop
 * @desc    Stop HLS live streaming
 * @access  Public
 * @body    { streamKey?: string }
 */
router.post(
  '/stream/stop',
  asyncHandler(streamingController.stopLiveStream)
);

/**
 * @route   GET /api/stream/status/:streamKey?
 * @desc    Get HLS streaming status
 * @access  Public
 */
router.get(
  '/stream/status/:streamKey?',
  asyncHandler(streamingController.getLiveStreamStatus)
);

/**
 * @route   GET /api/tunnel/status
 * @desc    Get ngrok tunnel status
 * @access  Public
 */
router.get(
  '/tunnel/status',
  asyncHandler(streamingController.getTunnelStatus)
);

export default router;

