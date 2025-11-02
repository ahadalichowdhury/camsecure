/**
 * Camera Routes
 * API endpoints for camera management
 */

import express from 'express';
import { body } from 'express-validator';
import * as cameraController from '../controllers/camera.controller.js';
import { authenticate, checkSubscription } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error-handler.js';

const router = express.Router();

/**
 * @route   POST /api/cameras
 * @desc    Create new camera
 * @access  Private
 */
router.post(
  '/cameras',
  authenticate,
  checkSubscription,
  [
    body('name').trim().notEmpty().withMessage('Camera name is required'),
    body('rtspUrl').notEmpty().withMessage('RTSP URL is required'),
    body('location').optional().trim(),
  ],
  asyncHandler(cameraController.createCamera)
);

/**
 * @route   GET /api/cameras
 * @desc    Get all user cameras
 * @access  Private
 */
router.get(
  '/cameras',
  authenticate,
  asyncHandler(cameraController.getCameras)
);

/**
 * @route   GET /api/cameras/:id
 * @desc    Get single camera
 * @access  Private
 */
router.get(
  '/cameras/:id',
  authenticate,
  asyncHandler(cameraController.getCamera)
);

/**
 * @route   PUT /api/cameras/:id
 * @desc    Update camera
 * @access  Private
 */
router.put(
  '/cameras/:id',
  authenticate,
  [
    body('name').optional().trim().notEmpty().withMessage('Camera name cannot be empty'),
    body('location').optional().trim(),
  ],
  asyncHandler(cameraController.updateCamera)
);

/**
 * @route   DELETE /api/cameras/:id
 * @desc    Delete camera
 * @access  Private
 */
router.delete(
  '/cameras/:id',
  authenticate,
  asyncHandler(cameraController.deleteCamera)
);

/**
 * @route   GET /api/cameras/:id/recordings
 * @desc    Get camera recordings
 * @access  Private
 */
router.get(
  '/cameras/:id/recordings',
  authenticate,
  asyncHandler(cameraController.getCameraRecordings)
);

/**
 * @route   PATCH /api/cameras/:id/status
 * @desc    Update camera status
 * @access  Private
 */
router.patch(
  '/cameras/:id/status',
  authenticate,
  [body('status').isIn(['online', 'offline', 'recording', 'error']).withMessage('Invalid status')],
  asyncHandler(cameraController.updateCameraStatus)
);

/**
 * @route   GET /api/cameras/:id/stats
 * @desc    Get camera statistics
 * @access  Private
 */
router.get(
  '/cameras/:id/stats',
  authenticate,
  asyncHandler(cameraController.getCameraStats)
);

export default router;

