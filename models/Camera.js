/**
 * Camera Model
 * Database schema for user cameras
 */

import mongoose from 'mongoose';

const cameraSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: [true, 'Camera name is required'],
    trim: true,
  },
  rtspUrl: {
    type: String,
    required: [true, 'RTSP URL is required'],
  },
  location: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    enum: ['online', 'offline', 'recording', 'error'],
    default: 'offline',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  settings: {
    recordingEnabled: {
      type: Boolean,
      default: true,
    },
    recordingDuration: {
      type: Number,
      default: 10, // minutes
    },
    cloudUploadEnabled: {
      type: Boolean,
      default: true,
    },
    streamingEnabled: {
      type: Boolean,
      default: false,
    },
    motionDetection: {
      type: Boolean,
      default: false,
    },
    resolution: {
      type: String,
      enum: ['1080p', '720p', '480p'],
      default: '1080p',
    },
  },
  stats: {
    totalRecordings: {
      type: Number,
      default: 0,
    },
    totalStorageUsed: {
      type: Number,
      default: 0, // bytes
    },
    lastRecording: Date,
    lastOnline: Date,
    uptime: {
      type: Number,
      default: 0, // seconds
    },
  },
  metadata: {
    manufacturer: String,
    model: String,
    firmware: String,
    resolution: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Update timestamp on save
cameraSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

// Index for faster queries
cameraSchema.index({ userId: 1, isActive: 1 });
cameraSchema.index({ status: 1 });

// Virtual for formatted storage size
cameraSchema.virtual('storageUsedFormatted').get(function () {
  const gb = this.stats.totalStorageUsed / (1024 ** 3);
  return `${gb.toFixed(2)} GB`;
});

const Camera = mongoose.model('Camera', cameraSchema);

export default Camera;

