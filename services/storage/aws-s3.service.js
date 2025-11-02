/**
 * AWS S3 Storage Service
 * Handles file uploads to Amazon S3
 */

import AWS from 'aws-sdk';
import fs from 'fs-extra';
import path from 'path';
import config from '../../config/index.js';
import { logError, logInfo, logUploadSuccess } from '../../utils/logger.js';

/**
 * AWS S3 Service Class
 */
class AWSS3Service {
  constructor() {
    this.s3 = null;
    this.initialized = false;
  }

  /**
   * Initialize AWS S3 client
   */
  async initialize() {
    try {
      const { accessKeyId, secretAccessKey, region, bucket } = config.storage.awsS3;

      if (!accessKeyId || !secretAccessKey || !bucket) {
        throw new Error('AWS S3 credentials not configured');
      }

      AWS.config.update({
        accessKeyId,
        secretAccessKey,
        region,
      });

      this.s3 = new AWS.S3();
      this.bucket = bucket;
      this.initialized = true;

      logInfo('✅ AWS S3 service initialized');
    } catch (error) {
      logError('AWS S3 initialization', error);
      throw error;
    }
  }

  /**
   * Upload file to S3
   * @param {string} filePath - Local file path
   * @param {string} filename - File name to use in S3
   * @returns {Promise<Object>} Upload result
   */
  async uploadFile(filePath, filename = null) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const fileName = filename || path.basename(filePath);
      const fileContent = await fs.readFile(filePath);

      const params = {
        Bucket: this.bucket,
        Key: `recordings/${fileName}`,
        Body: fileContent,
        ContentType: 'video/mp4',
      };

      logInfo(`☁️  Uploading ${fileName} to AWS S3...`);

      const result = await this.s3.upload(params).promise();

      logUploadSuccess(fileName, 'AWS S3');

      return {
        success: true,
        location: result.Location,
        bucket: result.Bucket,
        key: result.Key,
        etag: result.ETag,
      };
    } catch (error) {
      logError('AWS S3 upload', error);
      throw error;
    }
  }

  /**
   * Get storage information
   * @returns {Promise<Object>} Storage details
   */
  async getStorageInfo() {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const params = {
        Bucket: this.bucket,
        Prefix: 'recordings/',
      };

      const data = await this.s3.listObjectsV2(params).promise();
      
      let totalSize = 0;
      let fileCount = 0;

      if (data.Contents) {
        data.Contents.forEach(item => {
          totalSize += item.Size;
          fileCount++;
        });
      }

      return {
        fileCount,
        totalSizeGB: (totalSize / (1024 ** 3)).toFixed(2),
        totalSizeMB: (totalSize / (1024 ** 2)).toFixed(2),
      };
    } catch (error) {
      logError('AWS S3 storage info', error);
      throw error;
    }
  }

  /**
   * List files in S3 bucket
   * @param {number} maxResults - Maximum number of results
   * @returns {Promise<Array>} List of files
   */
  async listFiles(maxResults = 20) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const params = {
        Bucket: this.bucket,
        Prefix: 'recordings/',
        MaxKeys: maxResults,
      };

      const data = await this.s3.listObjectsV2(params).promise();
      
      const files = (data.Contents || []).map(item => ({
        key: item.Key,
        name: path.basename(item.Key),
        size: item.Size,
        sizeInMB: (item.Size / (1024 * 1024)).toFixed(2),
        lastModified: item.LastModified,
        etag: item.ETag,
      }));

      return files;
    } catch (error) {
      logError('AWS S3 list files', error);
      throw error;
    }
  }

  /**
   * Delete file from S3
   * @param {string} key - S3 object key
   * @returns {Promise<boolean>} Success status
   */
  async deleteFile(key) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const params = {
        Bucket: this.bucket,
        Key: key,
      };

      await this.s3.deleteObject(params).promise();
      logInfo(`🗑️  Deleted file from S3: ${key}`);
      return true;
    } catch (error) {
      logError('AWS S3 delete file', error);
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
      
      // Sort by last modified (oldest first)
      files.sort((a, b) => new Date(a.lastModified) - new Date(b.lastModified));
      
      let deletedCount = 0;
      for (let i = 0; i < Math.min(count, files.length); i++) {
        await this.deleteFile(files[i].key);
        deletedCount++;
      }
      
      return deletedCount;
    } catch (error) {
      logError('AWS S3 delete oldest', error);
      return 0;
    }
  }
}

// Export singleton instance
export default new AWSS3Service();

