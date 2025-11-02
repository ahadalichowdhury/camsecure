/**
 * Logger Utility
 * Provides centralized logging functionality using Winston
 */

import winston from 'winston';
import path from 'path';
import fs from 'fs-extra';
import config from '../config/index.js';

// Ensure logs directory exists
const logsDir = path.dirname(config.paths.logs);
await fs.ensureDir(logsDir);

// Define custom log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    const log = `${timestamp} [${level.toUpperCase()}]: ${message}`;
    return stack ? `${log}\n${stack}` : log;
  })
);

// Create Winston logger instance
const logger = winston.createLogger({
  level: config.logging.level,
  format: logFormat,
  transports: [
    // Console transport with colorization
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        logFormat
      ),
    }),
    // File transport for all logs
    new winston.transports.File({
      filename: config.paths.logs,
      maxsize: 10485760, // 10MB
      maxFiles: 5,
    }),
    // Separate file for errors only
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 10485760,
      maxFiles: 5,
    }),
  ],
});

/**
 * Stream recording start event
 * @param {string} rtspUrl - RTSP stream URL
 */
export function logStreamStart(rtspUrl) {
  logger.info(`🎥 Starting RTSP stream recording from: ${rtspUrl}`);
}

/**
 * Stream recording stop event
 * @param {string} filename - Recording filename
 */
export function logStreamStop(filename) {
  logger.info(`⏹️  Stopped RTSP stream recording: ${filename}`);
}

/**
 * File upload event
 * @param {string} filename - File being uploaded
 * @param {string} provider - Storage provider
 */
export function logUploadStart(filename, provider) {
  logger.info(`☁️  Uploading ${filename} to ${provider}...`);
}

/**
 * File upload success
 * @param {string} filename - File uploaded
 * @param {string} provider - Storage provider
 */
export function logUploadSuccess(filename, provider) {
  logger.info(`✅ Successfully uploaded ${filename} to ${provider}`);
}

/**
 * File upload failure
 * @param {string} filename - File that failed to upload
 * @param {Error} error - Error object
 */
export function logUploadError(filename, error) {
  logger.error(`❌ Failed to upload ${filename}: ${error.message}`, error);
}

/**
 * Storage cleanup event
 * @param {number} deletedCount - Number of files deleted
 */
export function logCleanup(deletedCount) {
  logger.info(`🧹 Cleanup completed. Deleted ${deletedCount} old recording(s)`);
}

/**
 * General error logging
 * @param {string} context - Context where error occurred
 * @param {Error} error - Error object
 */
export function logError(context, error) {
  logger.error(`❌ Error in ${context}: ${error.message}`, error);
}

/**
 * General info logging
 * @param {string} message - Info message
 */
export function logInfo(message) {
  logger.info(message);
}

/**
 * Warning logging
 * @param {string} message - Warning message
 */
export function logWarn(message) {
  logger.warn(`⚠️  ${message}`);
}

/**
 * Debug logging
 * @param {string} message - Debug message
 */
export function logDebug(message) {
  logger.debug(message);
}

export default logger;

