/**
 * Error Handler Middleware
 * Centralized error handling for Express application
 */

import { logError } from '../utils/logger.js';

/**
 * Custom API Error class
 */
export class ApiError extends Error {
  constructor(statusCode, message, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Not Found Handler
 * Handles 404 errors for undefined routes
 */
export function notFoundHandler(req, res, next) {
  const error = new ApiError(404, `Route not found: ${req.originalUrl}`);
  next(error);
}

/**
 * Global Error Handler
 * Catches and formats all errors
 */
export function errorHandler(err, req, res, next) {
  let { statusCode, message } = err;
  
  // Default to 500 if no status code is set
  statusCode = statusCode || 500;
  
  // Log error details
  logError(req.path, err);
  
  // Send error response
  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}

/**
 * Async Handler Wrapper
 * Wraps async route handlers to catch errors automatically
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export default {
  ApiError,
  notFoundHandler,
  errorHandler,
  asyncHandler,
};

