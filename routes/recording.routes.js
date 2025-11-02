/**
 * Recording Routes
 * Defines routes for recording file operations
 */

import express from 'express';
import * as recordingController from '../controllers/recording.controller.js';
import { asyncHandler } from '../middleware/error-handler.js';
import { validateRecordingId, validateUploadRequest } from '../middleware/validation.js';

const router = express.Router();

/**
 * @route   GET /api/list-recordings
 * @desc    List all local recordings
 * @access  Public
 */
router.get(
  '/list-recordings',
  asyncHandler(recordingController.listRecordings)
);

/**
 * @route   GET /api/recordings/:id
 * @desc    Get single recording details
 * @access  Public
 */
router.get(
  '/recordings/:id',
  validateRecordingId,
  asyncHandler(recordingController.getRecording)
);

/**
 * @route   POST /api/upload/:id
 * @desc    Upload recording to cloud storage
 * @access  Public
 */
router.post(
  '/upload/:id',
  validateUploadRequest,
  asyncHandler(recordingController.uploadRecording)
);

/**
 * @route   DELETE /api/recordings/:id
 * @desc    Delete local recording
 * @access  Public
 */
router.delete(
  '/recordings/:id',
  validateRecordingId,
  asyncHandler(recordingController.deleteRecording)
);

/**
 * @route   POST /api/recordings/cleanup
 * @desc    Cleanup old recordings
 * @access  Public
 */
router.post(
  '/recordings/cleanup',
  asyncHandler(recordingController.cleanupRecordings)
);

/**
 * @route   GET /api/storage/info
 * @desc    Get cloud storage information
 * @access  Public
 */
router.get(
  '/storage/info',
  asyncHandler(recordingController.getCloudStorageInfo)
);

/**
 * @route   GET /api/storage/files
 * @desc    List cloud storage files
 * @access  Public
 */
router.get(
  '/storage/files',
  asyncHandler(recordingController.getCloudFiles)
);

export default router;

