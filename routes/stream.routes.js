/**
 * Stream Routes
 * Defines routes for RTSP stream recording operations
 */

import express from 'express';
import * as streamController from '../controllers/stream.controller.js';
import { asyncHandler } from '../middleware/error-handler.js';
import { validateStreamStart } from '../middleware/validation.js';

const router = express.Router();

/**
 * @route   POST /api/start-stream
 * @desc    Start RTSP stream recording
 * @access  Public
 * @body    { rtspUrl?: string, duration?: number }
 */
router.post(
  '/start-stream',
  validateStreamStart,
  asyncHandler(streamController.startStream)
);

/**
 * @route   POST /api/stop-stream
 * @desc    Stop RTSP stream recording
 * @access  Public
 * @body    { rtspUrl?: string }
 */
router.post(
  '/stop-stream',
  asyncHandler(streamController.stopStream)
);

/**
 * @route   GET /api/stream/status
 * @desc    Get active recording status
 * @access  Public
 */
router.get(
  '/stream/status',
  asyncHandler(streamController.getStreamStatus)
);

export default router;

