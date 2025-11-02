/**
 * Storage Factory
 * Factory pattern to get the appropriate storage service based on configuration
 */

import config from '../../config/index.js';
import { logError, logInfo } from '../../utils/logger.js';
import awsS3Service from './aws-s3.service.js';
import dropboxService from './dropbox.service.js';
import googleDriveService from './google-drive.service.js';

/**
 * Get storage service instance based on configuration
 * @returns {Object} Storage service instance
 */
export function getStorageService() {
  const provider = config.storage.provider.toLowerCase();

  switch (provider) {
    case 'google-drive':
      return googleDriveService;
    case 'aws-s3':
      return awsS3Service;
    case 'dropbox':
      return dropboxService;
    default:
      throw new Error(`Unknown storage provider: ${provider}`);
  }
}

/**
 * Upload file to configured storage provider
 * @param {string} filePath - Local file path
 * @param {string} filename - Optional filename
 * @returns {Promise<Object>} Upload result
 */
export async function uploadToCloud(filePath, filename = null) {
  try {
    const service = getStorageService();
    logInfo(`☁️  Using storage provider: ${config.storage.provider}`);
    return await service.uploadFile(filePath, filename);
  } catch (error) {
    logError('uploadToCloud', error);
    throw error;
  }
}

/**
 * Get storage information from configured provider
 * @returns {Promise<Object>} Storage info
 */
export async function getStorageInfo() {
  try {
    const service = getStorageService();
    return await service.getStorageInfo();
  } catch (error) {
    logError('getStorageInfo', error);
    throw error;
  }
}

/**
 * List files from configured storage provider
 * @param {number} maxResults - Maximum results
 * @returns {Promise<Array>} List of files
 */
export async function listCloudFiles(maxResults = 20) {
  try {
    const service = getStorageService();
    return await service.listFiles(maxResults);
  } catch (error) {
    logError('listCloudFiles', error);
    throw error;
  }
}

/**
 * Delete oldest files from cloud storage
 * @param {number} count - Number of files to delete
 * @returns {Promise<number>} Number deleted
 */
export async function deleteOldestCloudFiles(count = 1) {
  try {
    const service = getStorageService();
    return await service.deleteOldestFiles(count);
  } catch (error) {
    logError('deleteOldestCloudFiles', error);
    return 0;
  }
}

/**
 * Initialize storage service
 * @returns {Promise<void>}
 */
export async function initializeStorage() {
  try {
    const service = getStorageService();
    if (!service.initialized) {
      await service.initialize();
    }
  } catch (error) {
    logError('initializeStorage', error);
    throw error;
  }
}

export default {
  getStorageService,
  uploadToCloud,
  getStorageInfo,
  listCloudFiles,
  deleteOldestCloudFiles,
  initializeStorage,
};

