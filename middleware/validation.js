/**
 * Validation Middleware
 * Request validation for API endpoints
 */

import { ApiError } from './error-handler.js';

/**
 * Validate stream start request
 */
export function validateStreamStart(req, res, next) {
  const { rtspUrl } = req.body;
  
  if (rtspUrl && typeof rtspUrl === 'string' && !rtspUrl.startsWith('rtsp://')) {
    throw new ApiError(400, 'Invalid RTSP URL format. Must start with rtsp://');
  }
  
  next();
}

/**
 * Validate recording ID parameter
 */
export function validateRecordingId(req, res, next) {
  const { id } = req.params;
  
  if (!id || typeof id !== 'string' || id.trim() === '') {
    throw new ApiError(400, 'Invalid recording ID');
  }
  
  next();
}

/**
 * Validate upload request
 */
export function validateUploadRequest(req, res, next) {
  const { id } = req.params;
  
  if (!id || typeof id !== 'string' || id.trim() === '') {
    throw new ApiError(400, 'Invalid recording ID for upload');
  }
  
  next();
}

export default {
  validateStreamStart,
  validateRecordingId,
  validateUploadRequest,
};

