/**
 * Camera Controller
 * API for camera management
 */

import Camera from '../models/Camera.js';
import Recording from '../models/Recording.js';
import { logInfo, logError } from '../utils/logger.js';

/**
 * Create new camera
 * @route POST /api/cameras
 */
export async function createCamera(req, res, next) {
  try {
    const { name, rtspUrl, location } = req.body;
    const userId = req.user._id;

    // Check camera limit based on user plan
    const existingCameras = await Camera.countDocuments({ userId, isActive: true });
    
    if (existingCameras >= req.user.limits.maxCameras) {
      return res.status(403).json({
        success: false,
        message: `Your plan allows ${req.user.limits.maxCameras} camera(s). Please upgrade to add more.`,
      });
    }

    const camera = new Camera({
      userId,
      name,
      rtspUrl,
      location,
      status: 'offline',
    });

    await camera.save();

    logInfo(`Camera added: ${name} by user ${req.user.email}`);

    res.status(201).json({
      success: true,
      message: 'Camera added successfully',
      data: camera,
    });
  } catch (error) {
    logError('Create camera', error);
    next(error);
  }
}

/**
 * Get all user cameras
 * @route GET /api/cameras
 */
export async function getCameras(req, res, next) {
  try {
    const cameras = await Camera.find({
      userId: req.user._id,
      isActive: true,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        cameras,
        count: cameras.length,
      },
    });
  } catch (error) {
    logError('Get cameras', error);
    next(error);
  }
}

/**
 * Get single camera
 * @route GET /api/cameras/:id
 */
export async function getCamera(req, res, next) {
  try {
    const camera = await Camera.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!camera) {
      return res.status(404).json({
        success: false,
        message: 'Camera not found',
      });
    }

    res.status(200).json({
      success: true,
      data: camera,
    });
  } catch (error) {
    logError('Get camera', error);
    next(error);
  }
}

/**
 * Update camera
 * @route PUT /api/cameras/:id
 */
export async function updateCamera(req, res, next) {
  try {
    const { name, location, settings } = req.body;
    
    const camera = await Camera.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!camera) {
      return res.status(404).json({
        success: false,
        message: 'Camera not found',
      });
    }

    if (name) camera.name = name;
    if (location) camera.location = location;
    if (settings) {
      camera.settings = { ...camera.settings, ...settings };
    }

    await camera.save();

    logInfo(`Camera updated: ${camera.name} by user ${req.user.email}`);

    res.status(200).json({
      success: true,
      message: 'Camera updated successfully',
      data: camera,
    });
  } catch (error) {
    logError('Update camera', error);
    next(error);
  }
}

/**
 * Delete camera
 * @route DELETE /api/cameras/:id
 */
export async function deleteCamera(req, res, next) {
  try {
    const camera = await Camera.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!camera) {
      return res.status(404).json({
        success: false,
        message: 'Camera not found',
      });
    }

    camera.isActive = false;
    await camera.save();

    logInfo(`Camera deleted: ${camera.name} by user ${req.user.email}`);

    res.status(200).json({
      success: true,
      message: 'Camera deleted successfully',
    });
  } catch (error) {
    logError('Delete camera', error);
    next(error);
  }
}

/**
 * Get camera recordings
 * @route GET /api/cameras/:id/recordings
 */
export async function getCameraRecordings(req, res, next) {
  try {
    const camera = await Camera.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!camera) {
      return res.status(404).json({
        success: false,
        message: 'Camera not found',
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const recordings = await Recording.find({
      cameraId: camera._id,
      userId: req.user._id,
    })
      .sort({ startTime: -1 })
      .limit(limit)
      .skip(skip);

    const total = await Recording.countDocuments({
      cameraId: camera._id,
      userId: req.user._id,
    });

    res.status(200).json({
      success: true,
      data: {
        recordings,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    logError('Get camera recordings', error);
    next(error);
  }
}

/**
 * Update camera status
 * @route PATCH /api/cameras/:id/status
 */
export async function updateCameraStatus(req, res, next) {
  try {
    const { status } = req.body;
    
    const camera = await Camera.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!camera) {
      return res.status(404).json({
        success: false,
        message: 'Camera not found',
      });
    }

    camera.status = status;
    if (status === 'online') {
      camera.stats.lastOnline = new Date();
    }

    await camera.save();

    res.status(200).json({
      success: true,
      data: camera,
    });
  } catch (error) {
    logError('Update camera status', error);
    next(error);
  }
}

/**
 * Get camera statistics
 * @route GET /api/cameras/:id/stats
 */
export async function getCameraStats(req, res, next) {
  try {
    const camera = await Camera.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!camera) {
      return res.status(404).json({
        success: false,
        message: 'Camera not found',
      });
    }

    // Get recording statistics
    const recordingStats = await Recording.aggregate([
      { $match: { cameraId: camera._id } },
      {
        $group: {
          _id: null,
          totalRecordings: { $sum: 1 },
          totalSize: { $sum: '$size' },
          totalDuration: { $sum: '$duration' },
        },
      },
    ]);

    const stats = recordingStats.length > 0 ? recordingStats[0] : {
      totalRecordings: 0,
      totalSize: 0,
      totalDuration: 0,
    };

    res.status(200).json({
      success: true,
      data: {
        camera: camera.stats,
        recordings: stats,
      },
    });
  } catch (error) {
    logError('Get camera stats', error);
    next(error);
  }
}

export default {
  createCamera,
  getCameras,
  getCamera,
  updateCamera,
  deleteCamera,
  getCameraRecordings,
  updateCameraStatus,
  getCameraStats,
};

