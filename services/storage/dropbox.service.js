/**
 * Dropbox Storage Service
 * Handles file uploads to Dropbox
 */

import { Dropbox } from 'dropbox';
import fs from 'fs-extra';
import path from 'path';
import config from '../../config/index.js';
import { logInfo, logError, logUploadSuccess } from '../../utils/logger.js';

/**
 * Dropbox Service Class
 */
class DropboxService {
  constructor() {
    this.dbx = null;
    this.initialized = false;
  }

  /**
   * Initialize Dropbox client
   */
  async initialize() {
    try {
      const { accessToken, folderPath } = config.storage.dropbox;

      if (!accessToken) {
        throw new Error('Dropbox access token not configured');
      }

      this.dbx = new Dropbox({ accessToken });
      this.folderPath = folderPath;
      this.initialized = true;

      logInfo('✅ Dropbox service initialized');
    } catch (error) {
      logError('Dropbox initialization', error);
      throw error;
    }
  }

  /**
   * Upload file to Dropbox
   * @param {string} filePath - Local file path
   * @param {string} filename - File name to use in Dropbox
   * @returns {Promise<Object>} Upload result
   */
  async uploadFile(filePath, filename = null) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const fileName = filename || path.basename(filePath);
      const fileContent = await fs.readFile(filePath);
      const dropboxPath = `${this.folderPath}/${fileName}`;

      logInfo(`☁️  Uploading ${fileName} to Dropbox...`);

      const response = await this.dbx.filesUpload({
        path: dropboxPath,
        contents: fileContent,
        mode: { '.tag': 'overwrite' },
        autorename: true,
        mute: false,
      });

      logUploadSuccess(fileName, 'Dropbox');

      return {
        success: true,
        name: response.result.name,
        path: response.result.path_display,
        id: response.result.id,
        size: response.result.size,
        serverModified: response.result.server_modified,
      };
    } catch (error) {
      logError('Dropbox upload', error);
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
      const response = await this.dbx.usersGetSpaceUsage();
      const quota = response.result;

      const used = quota.used;
      const allocated = quota.allocation.allocated;
      const available = allocated - used;

      return {
        used: (used / (1024 ** 3)).toFixed(2),
        allocated: (allocated / (1024 ** 3)).toFixed(2),
        available: (available / (1024 ** 3)).toFixed(2),
        percentUsed: ((used / allocated) * 100).toFixed(2),
      };
    } catch (error) {
      logError('Dropbox storage info', error);
      throw error;
    }
  }

  /**
   * List files in Dropbox folder
   * @param {number} maxResults - Maximum number of results
   * @returns {Promise<Array>} List of files
   */
  async listFiles(maxResults = 20) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const response = await this.dbx.filesListFolder({
        path: this.folderPath,
        limit: maxResults,
      });

      const files = response.result.entries
        .filter(entry => entry['.tag'] === 'file')
        .map(file => ({
          id: file.id,
          name: file.name,
          path: file.path_display,
          size: file.size,
          sizeInMB: (file.size / (1024 * 1024)).toFixed(2),
          serverModified: file.server_modified,
          clientModified: file.client_modified,
        }));

      return files;
    } catch (error) {
      logError('Dropbox list files', error);
      throw error;
    }
  }

  /**
   * Delete file from Dropbox
   * @param {string} filePath - Dropbox file path
   * @returns {Promise<boolean>} Success status
   */
  async deleteFile(filePath) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      await this.dbx.filesDeleteV2({ path: filePath });
      logInfo(`🗑️  Deleted file from Dropbox: ${filePath}`);
      return true;
    } catch (error) {
      logError('Dropbox delete file', error);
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
      
      // Sort by server modified time (oldest first)
      files.sort((a, b) => new Date(a.serverModified) - new Date(b.serverModified));
      
      let deletedCount = 0;
      for (let i = 0; i < Math.min(count, files.length); i++) {
        await this.deleteFile(files[i].path);
        deletedCount++;
      }
      
      return deletedCount;
    } catch (error) {
      logError('Dropbox delete oldest', error);
      return 0;
    }
  }
}

// Export singleton instance
export default new DropboxService();

