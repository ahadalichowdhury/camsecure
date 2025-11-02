/**
 * Recording Model
 * Database schema for video recordings
 */

import mongoose from 'mongoose';

const recordingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  cameraId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Camera',
    required: true,
    index: true,
  },
  filename: {
    type: String,
    required: true,
  },
  localPath: String,
  cloudPath: String,
  cloudProvider: {
    type: String,
    enum: ['google-drive', 'aws-s3', 'dropbox', 'none'],
    default: 'none',
  },
  size: {
    type: Number,
    required: true, // bytes
  },
  duration: {
    type: Number, // seconds
  },
  format: {
    type: String,
    default: 'mp4',
  },
  resolution: String,
  fps: Number,
  status: {
    type: String,
    enum: ['recording', 'completed', 'uploading', 'uploaded', 'failed', 'deleted'],
    default: 'recording',
  },
  isEncrypted: {
    type: Boolean,
    default: false,
  },
  uploadedAt: Date,
  deletedAt: Date,
  startTime: {
    type: Date,
    required: true,
  },
  endTime: Date,
  thumbnailPath: String,
  metadata: {
    codec: String,
    bitrate: Number,
    hasAudio: Boolean,
    motionDetected: Boolean,
    events: [{
      type: String,
      timestamp: Date,
      description: String,
    }],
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
recordingSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

// Indexes for faster queries
recordingSchema.index({ userId: 1, cameraId: 1, createdAt: -1 });
recordingSchema.index({ status: 1 });
recordingSchema.index({ startTime: 1, endTime: 1 });

// Virtual for formatted file size
recordingSchema.virtual('sizeFormatted').get(function () {
  const mb = this.size / (1024 ** 2);
  if (mb < 1024) {
    return `${mb.toFixed(2)} MB`;
  }
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
});

// Virtual for formatted duration
recordingSchema.virtual('durationFormatted').get(function () {
  if (!this.duration) return 'N/A';
  
  const hours = Math.floor(this.duration / 3600);
  const minutes = Math.floor((this.duration % 3600) / 60);
  const seconds = this.duration % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  } else {
    return `${seconds}s`;
  }
});

const Recording = mongoose.model('Recording', recordingSchema);

export default Recording;

