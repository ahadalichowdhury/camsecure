/**
 * Configuration Module
 * Centralizes all environment variables and configuration settings
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables
dotenv.config();

// Get current directory path (ES module compatible)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Application configuration object
 */
const config = {
  // Server configuration
  server: {
    port: parseInt(process.env.PORT) || 3000,
    env: process.env.NODE_ENV || 'development',
  },

  // RTSP stream configuration
  rtsp: {
    url: process.env.RTSP_URL || 'rtsp://localhost:554/stream',
    recordingDuration: parseInt(process.env.RECORDING_DURATION_MINUTES) || 10,
  },

  // Storage paths
  paths: {
    recordings: process.env.RECORDINGS_PATH || path.join(process.cwd(), 'recordings'),
    hls: process.env.HLS_PATH || path.join(process.cwd(), 'public', 'hls'),
    logs: process.env.LOG_FILE_PATH || path.join(process.cwd(), 'logs', 'app.log'),
    root: process.cwd(),
  },

  // HLS streaming configuration
  hls: {
    enabled: process.env.ENABLE_HLS_STREAMING !== 'false',
    segmentDuration: parseInt(process.env.HLS_SEGMENT_DURATION) || 2,
    playlistSize: parseInt(process.env.HLS_PLAYLIST_SIZE) || 10,
  },

  // Ngrok configuration
  ngrok: {
    enabled: process.env.ENABLE_NGROK === 'true',
    authtoken: process.env.NGROK_AUTHTOKEN,
  },

  // Cloud storage configuration
  storage: {
    provider: process.env.STORAGE_PROVIDER || 'google-drive',
    
    // Google Drive
    googleDrive: {
      clientId: process.env.GOOGLE_DRIVE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_DRIVE_CLIENT_SECRET,
      redirectUri: process.env.GOOGLE_DRIVE_REDIRECT_URI,
      refreshToken: process.env.GOOGLE_DRIVE_REFRESH_TOKEN,
      folderId: process.env.GOOGLE_DRIVE_FOLDER_ID,
    },
    
    // AWS S3
    awsS3: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      region: process.env.AWS_REGION || 'us-east-1',
      bucket: process.env.AWS_S3_BUCKET,
    },
    
    // Dropbox
    dropbox: {
      accessToken: process.env.DROPBOX_ACCESS_TOKEN,
      folderPath: process.env.DROPBOX_FOLDER_PATH || '/RTSP-Recordings',
    },

    // Storage management
    maxStorageGB: parseInt(process.env.MAX_STORAGE_GB) || 50,
    cleanupIntervalHours: parseInt(process.env.CLEANUP_CHECK_INTERVAL_HOURS) || 1,
    deleteOldestOnFull: process.env.DELETE_OLDEST_ON_FULL === 'true',
  },

  // Encryption configuration
  encryption: {
    enabled: process.env.ENABLE_ENCRYPTION === 'true',
    key: process.env.ENCRYPTION_KEY || '',
  },

  // Logging configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    filePath: process.env.LOG_FILE_PATH || path.join(process.cwd(), 'logs', 'app.log'),
  },

  // Upload configuration
  upload: {
    auto: process.env.AUTO_UPLOAD === 'true',
    delaySeconds: parseInt(process.env.UPLOAD_DELAY_SECONDS) || 30,
  },
};

/**
 * Validates required configuration
 * @throws {Error} If required configuration is missing
 */
export function validateConfig() {
  const provider = config.storage.provider;
  
  if (provider === 'google-drive') {
    if (!config.storage.googleDrive.clientId || !config.storage.googleDrive.clientSecret) {
      console.warn('⚠️  Google Drive credentials not configured. Upload functionality will be limited.');
    }
  } else if (provider === 'aws-s3') {
    if (!config.storage.awsS3.accessKeyId || !config.storage.awsS3.secretAccessKey) {
      console.warn('⚠️  AWS S3 credentials not configured. Upload functionality will be limited.');
    }
  } else if (provider === 'dropbox') {
    if (!config.storage.dropbox.accessToken) {
      console.warn('⚠️  Dropbox credentials not configured. Upload functionality will be limited.');
    }
  }

  if (config.encryption.enabled && config.encryption.key.length < 32) {
    throw new Error('Encryption key must be at least 32 characters long');
  }
}

export default config;

