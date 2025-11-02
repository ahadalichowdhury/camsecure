/**
 * Recording Controller
 * Handles recording file operations and cloud uploads
 */

import { getStorageInfo, listCloudFiles, uploadToCloud } from '../services/storage/storage.factory.js';
import * as fileManager from '../utils/file-manager.js';
import { logError, logUploadError, logUploadStart } from '../utils/logger.js';

/**
 * List all local recordings
 * @route GET /api/list-recordings
 */
export async function listRecordings(req, res, next) {
  try {
    const recordings = await fileManager.listRecordings();
    const storageInfo = await fileManager.calculateTotalSize();

    res.status(200).json({
      success: true,
      data: {
        recordings,
        totalFiles: recordings.length,
        storage: storageInfo,
      },
    });
  } catch (error) {
    logError('listRecordings', error);
    next(error);
  }
}

/**
 * Get single recording details
 * @route GET /api/recordings/:id
 */
export async function getRecording(req, res, next) {
  try {
    const { id } = req.params;
    const recording = await fileManager.getRecordingByFilename(id);

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: 'Recording not found',
      });
    }

    res.status(200).json({
      success: true,
      data: recording,
    });
  } catch (error) {
    logError('getRecording', error);
    next(error);
  }
}

/**
 * Upload recording to cloud storage
 * @route POST /api/upload/:id
 */
export async function uploadRecording(req, res, next) {
  try {
    const { id } = req.params;
    const recording = await fileManager.getRecordingByFilename(id);

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: 'Recording not found',
      });
    }

    logUploadStart(recording.filename, 'cloud');

    // Upload to cloud
    const uploadResult = await uploadToCloud(recording.filepath, recording.filename);

    res.status(200).json({
      success: true,
      message: 'File uploaded successfully',
      data: uploadResult,
    });
  } catch (error) {
    logUploadError(req.params.id, error);
    next(error);
  }
}

/**
 * Delete local recording
 * @route DELETE /api/recordings/:id
 */
export async function deleteRecording(req, res, next) {
  try {
    const { id } = req.params;
    const recording = await fileManager.getRecordingByFilename(id);

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: 'Recording not found',
      });
    }

    const deleted = await fileManager.deleteRecording(recording.filename);

    if (deleted) {
      res.status(200).json({
        success: true,
        message: 'Recording deleted successfully',
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to delete recording',
      });
    }
  } catch (error) {
    logError('deleteRecording', error);
    next(error);
  }
}

/**
 * Get cloud storage information
 * @route GET /api/storage/info
 */
export async function getCloudStorageInfo(req, res, next) {
  try {
    const storageInfo = await getStorageInfo();

    res.status(200).json({
      success: true,
      data: storageInfo,
    });
  } catch (error) {
    logError('getCloudStorageInfo', error);
    next(error);
  }
}

/**
 * List cloud storage files
 * @route GET /api/storage/files
 */
export async function getCloudFiles(req, res, next) {
  try {
    const maxResults = parseInt(req.query.limit) || 20;
    const files = await listCloudFiles(maxResults);

    res.status(200).json({
      success: true,
      data: {
        files,
        count: files.length,
      },
    });
  } catch (error) {
    logError('getCloudFiles', error);
    next(error);
  }
}

/**
 * Cleanup old recordings
 * @route POST /api/recordings/cleanup
 */
export async function cleanupRecordings(req, res, next) {
  try {
    const deletedCount = await fileManager.cleanupOldRecordings();

    res.status(200).json({
      success: true,
      message: `Cleanup completed. Deleted ${deletedCount} old recording(s)`,
      deletedCount,
    });
  } catch (error) {
    logError('cleanupRecordings', error);
    next(error);
  }
}

export default {
  listRecordings,
  getRecording,
  uploadRecording,
  deleteRecording,
  getCloudStorageInfo,
  getCloudFiles,
  cleanupRecordings,
};

