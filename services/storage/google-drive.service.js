/**
 * Google Drive Storage Service
 * Handles file uploads to Google Drive
 */

import { google } from 'googleapis';
import fs from 'fs-extra';
import path from 'path';
import config from '../../config/index.js';
import { logInfo, logError, logUploadSuccess } from '../../utils/logger.js';

/**
 * Google Drive Service Class
 */
class GoogleDriveService {
  constructor() {
    this.oauth2Client = null;
    this.drive = null;
    this.initialized = false;
  }

  /**
   * Initialize Google Drive client
   */
  async initialize() {
    try {
      const { clientId, clientSecret, redirectUri, refreshToken } = config.storage.googleDrive;

      if (!clientId || !clientSecret || !refreshToken) {
        throw new Error('Google Drive credentials not configured');
      }

      this.oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
      
      this.oauth2Client.setCredentials({
        refresh_token: refreshToken,
      });

      this.drive = google.drive({ version: 'v3', auth: this.oauth2Client });
      this.initialized = true;
      
      logInfo('✅ Google Drive service initialized');
    } catch (error) {
      logError('GoogleDrive initialization', error);
      throw error;
    }
  }

  /**
   * Upload file to Google Drive
   * @param {string} filePath - Local file path
   * @param {string} filename - File name to use in Drive
   * @returns {Promise<Object>} Upload result
   */
  async uploadFile(filePath, filename = null) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const fileName = filename || path.basename(filePath);
      const fileMetadata = {
        name: fileName,
        parents: config.storage.googleDrive.folderId 
          ? [config.storage.googleDrive.folderId] 
          : undefined,
      };

      const media = {
        mimeType: 'video/mp4',
        body: fs.createReadStream(filePath),
      };

      logInfo(`☁️  Uploading ${fileName} to Google Drive...`);

      const response = await this.drive.files.create({
        requestBody: fileMetadata,
        media: media,
        fields: 'id, name, size, webViewLink',
      });

      logUploadSuccess(fileName, 'Google Drive');

      return {
        success: true,
        fileId: response.data.id,
        fileName: response.data.name,
        size: response.data.size,
        webViewLink: response.data.webViewLink,
      };
    } catch (error) {
      logError('GoogleDrive upload', error);
      throw error;
    }
  }

  /**
   * Get storage quota information
   * @returns {Promise<Object>} Storage quota details
   */
  async getStorageInfo() {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const response = await this.drive.about.get({
        fields: 'storageQuota',
      });

      const quota = response.data.storageQuota;
      const usedGB = (parseInt(quota.usage) / (1024 ** 3)).toFixed(2);
      const limitGB = (parseInt(quota.limit) / (1024 ** 3)).toFixed(2);
      const availableGB = ((parseInt(quota.limit) - parseInt(quota.usage)) / (1024 ** 3)).toFixed(2);

      return {
        used: usedGB,
        limit: limitGB,
        available: availableGB,
        percentUsed: ((parseInt(quota.usage) / parseInt(quota.limit)) * 100).toFixed(2),
      };
    } catch (error) {
      logError('GoogleDrive storage info', error);
      throw error;
    }
  }

  /**
   * List files in Google Drive folder
   * @param {number} maxResults - Maximum number of results
   * @returns {Promise<Array>} List of files
   */
  async listFiles(maxResults = 20) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const query = config.storage.googleDrive.folderId
        ? `'${config.storage.googleDrive.folderId}' in parents and trashed=false`
        : 'trashed=false';

      const response = await this.drive.files.list({
        q: query,
        pageSize: maxResults,
        fields: 'files(id, name, size, createdTime, modifiedTime, webViewLink)',
        orderBy: 'createdTime desc',
      });

      return response.data.files || [];
    } catch (error) {
      logError('GoogleDrive list files', error);
      throw error;
    }
  }

  /**
   * Delete file from Google Drive
   * @param {string} fileId - File ID to delete
   * @returns {Promise<boolean>} Success status
   */
  async deleteFile(fileId) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      await this.drive.files.delete({ fileId });
      logInfo(`🗑️  Deleted file from Google Drive: ${fileId}`);
      return true;
    } catch (error) {
      logError('GoogleDrive delete file', error);
      throw error;
    }
  }

  /**
   * Delete oldest files to free up space
   * @param {number} count - Number of oldest files to delete
   * @returns {Promise<number>} Number of files deleted
   */
  async deleteOldestFiles(count = 1) {
    try {
      const files = await this.listFiles(100);
      
      // Sort by creation time (oldest first)
      files.sort((a, b) => new Date(a.createdTime) - new Date(b.createdTime));
      
      let deletedCount = 0;
      for (let i = 0; i < Math.min(count, files.length); i++) {
        await this.deleteFile(files[i].id);
        deletedCount++;
      }
      
      return deletedCount;
    } catch (error) {
      logError('GoogleDrive delete oldest', error);
      return 0;
    }
  }
}

// Export singleton instance
export default new GoogleDriveService();

