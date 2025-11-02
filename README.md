# 🎥 RTSP Recording System

A production-grade Node.js backend system for smart RTSP camera stream recording with automatic cloud storage integration, encryption support, and intelligent storage management.

## 📋 Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [API Documentation](#api-documentation)
- [Cloud Storage Setup](#cloud-storage-setup)
- [Project Structure](#project-structure)
- [Troubleshooting](#troubleshooting)

## ✨ Features

### Core Functionality

- **RTSP Stream Recording**: Record camera streams in configurable time chunks (default 10 minutes)
- **Multi-Cloud Support**: Integrate with Google Drive, AWS S3, or Dropbox
- **Automatic Upload**: Background upload of completed recordings to cloud storage
- **Smart Storage Management**: Automatic cleanup when storage limits are reached
- **AES-256 Encryption**: Optional file encryption for enhanced security
- **RESTful API**: Complete API for stream control and file management
- **Web Dashboard**: Modern, responsive UI for system monitoring and control

### Advanced Features

- **Graceful Degradation**: Continue operation even if cloud storage is unavailable
- **Health Monitoring**: Comprehensive system health and status endpoints
- **Automatic Cleanup**: Scheduled cleanup jobs to manage disk space
- **Progress Tracking**: Real-time recording status and progress
- **Error Handling**: Robust error handling with detailed logging
- **Rate Limiting**: Built-in API rate limiting for security

## 🏗 Architecture

```
┌─────────────┐
│   Client    │
│  Dashboard  │
└──────┬──────┘
       │ HTTP/REST
       ▼
┌─────────────────────────────────────┐
│         Express Server              │
│  ┌─────────────────────────────┐   │
│  │   Routes & Controllers      │   │
│  └─────────────┬───────────────┘   │
│                ▼                    │
│  ┌─────────────────────────────┐   │
│  │   Services Layer            │   │
│  │  • FFmpeg Service           │   │
│  │  • Storage Factory          │   │
│  │  • Encryption Service       │   │
│  └─────────────┬───────────────┘   │
└────────────────┼───────────────────┘
                 ▼
     ┌───────────────────────┐
     │   External Services   │
     │  • RTSP Camera        │
     │  • Google Drive       │
     │  • AWS S3             │
     │  • Dropbox            │
     └───────────────────────┘
```

## 📦 Prerequisites

### Required Software

- **Node.js** >= 18.0.0
- **FFmpeg** >= 4.0 (must be installed and available in system PATH)
- **npm** or **yarn**

### FFmpeg Installation

**macOS:**

```bash
brew install ffmpeg
```

**Ubuntu/Debian:**

```bash
sudo apt update
sudo apt install ffmpeg
```

**Windows:**
Download from [ffmpeg.org](https://ffmpeg.org/download.html) and add to PATH

**Verify Installation:**

```bash
ffmpeg -version
```

### Cloud Storage Credentials

Choose at least one cloud storage provider and obtain credentials:

- **Google Drive**: OAuth2 credentials from Google Cloud Console
- **AWS S3**: Access Key ID and Secret Access Key
- **Dropbox**: Access Token from Dropbox App Console

## 🚀 Installation

### 1. Clone or Create Project Directory

```bash
cd /path/to/rtsp
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Create Environment Configuration

```bash
cp .env.example .env
```

### 4. Configure Environment Variables

Edit `.env` file with your settings (see [Configuration](#configuration))

### 5. Create Required Directories

```bash
mkdir -p recordings logs
```

## ⚙️ Configuration

### Environment Variables

Edit `.env` file with your configuration:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# RTSP Stream
RTSP_URL=rtsp://username:password@camera-ip:554/stream
RECORDING_DURATION_MINUTES=10
RECORDINGS_PATH=./recordings

# Storage Provider (google-drive | aws-s3 | dropbox)
STORAGE_PROVIDER=google-drive

# Google Drive Configuration
GOOGLE_DRIVE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_DRIVE_CLIENT_SECRET=your-client-secret
GOOGLE_DRIVE_REDIRECT_URI=http://localhost:3000/oauth2callback
GOOGLE_DRIVE_REFRESH_TOKEN=your-refresh-token
GOOGLE_DRIVE_FOLDER_ID=your-folder-id

# AWS S3 Configuration
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket-name

# Dropbox Configuration
DROPBOX_ACCESS_TOKEN=your-dropbox-access-token
DROPBOX_FOLDER_PATH=/RTSP-Recordings

# Storage Management
MAX_STORAGE_GB=50
CLEANUP_CHECK_INTERVAL_HOURS=1
DELETE_OLDEST_ON_FULL=true

# Encryption (optional)
ENABLE_ENCRYPTION=false
ENCRYPTION_KEY=your-32-character-encryption-key

# Upload Settings
AUTO_UPLOAD=true
UPLOAD_DELAY_SECONDS=30
```

## 🎯 Usage

### Start the Server

**Development Mode:**

```bash
npm run dev
```

**Production Mode:**

```bash
npm start
```

### Access the Dashboard

Open your browser and navigate to:

```
http://localhost:3000
```

### Using the Dashboard

1. **Start Recording**: Enter optional RTSP URL and duration, click "Start Recording"
2. **Stop Recording**: Click "Stop Recording" to end current recording
3. **View Recordings**: Browse all local recordings with file details
4. **Upload to Cloud**: Click "Upload" button on any recording
5. **Delete Recording**: Remove unwanted recordings
6. **Monitor Storage**: View local and cloud storage usage
7. **Cleanup**: Manually trigger cleanup of old files

## 📚 API Documentation

### Stream Control

#### Start Recording

```http
POST /api/start-stream
Content-Type: application/json

{
  "rtspUrl": "rtsp://camera-ip:554/stream",  // optional
  "duration": 10  // minutes, optional
}
```

**Response:**

```json
{
  "success": true,
  "message": "Recording started successfully",
  "data": {
    "sessionId": "1234567890",
    "outputPath": "recording_2024-01-15_12-30-45_abc123.mp4",
    "duration": 10,
    "rtspUrl": "rtsp://..."
  }
}
```

#### Stop Recording

```http
POST /api/stop-stream
Content-Type: application/json

{
  "rtspUrl": "rtsp://camera-ip:554/stream"  // optional
}
```

#### Get Stream Status

```http
GET /api/stream/status
```

### Recording Management

#### List Recordings

```http
GET /api/list-recordings
```

**Response:**

```json
{
  "success": true,
  "data": {
    "recordings": [
      {
        "id": "recording_2024-01-15_12-30-45_abc123",
        "filename": "recording_2024-01-15_12-30-45_abc123.mp4",
        "size": 104857600,
        "sizeInMB": "100.00",
        "created": "2024-01-15T12:30:45.000Z"
      }
    ],
    "totalFiles": 5,
    "storage": {
      "bytes": 524288000,
      "mb": "500.00",
      "gb": "0.49",
      "fileCount": 5
    }
  }
}
```

#### Upload Recording

```http
POST /api/upload/:id
```

#### Delete Recording

```http
DELETE /api/recordings/:id
```

#### Cleanup Old Recordings

```http
POST /api/recordings/cleanup
```

### Storage Information

#### Get Cloud Storage Info

```http
GET /api/storage/info
```

#### List Cloud Files

```http
GET /api/storage/files?limit=20
```

### Health Check

#### System Health

```http
GET /api/health
```

**Response:**

```json
{
  "success": true,
  "status": "healthy",
  "timestamp": "2024-01-15T12:30:45.000Z",
  "uptime": {
    "seconds": 3600,
    "formatted": "1h 0m 0s"
  },
  "system": {
    "platform": "darwin",
    "arch": "arm64",
    "nodeVersion": "v18.0.0"
  },
  "recordings": {
    "active": 1,
    "totalFiles": 5,
    "totalSize": "0.49 GB"
  }
}
```

## ☁️ Cloud Storage Setup

### Google Drive Setup

1. **Create Google Cloud Project**

   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Create new project
   - Enable Google Drive API

2. **Create OAuth2 Credentials**

   - Go to "Credentials" section
   - Create OAuth 2.0 Client ID
   - Add authorized redirect URI: `http://localhost:3000/oauth2callback`
   - Download credentials

3. **Generate Refresh Token**

   - Use the OAuth2 playground or provided script
   - Obtain refresh token
   - Add to `.env` file

4. **Create Drive Folder** (optional)
   - Create folder in Google Drive
   - Get folder ID from URL
   - Add to `.env` as `GOOGLE_DRIVE_FOLDER_ID`

### AWS S3 Setup

1. **Create S3 Bucket**

   - Go to AWS S3 Console
   - Create new bucket
   - Configure access permissions

2. **Create IAM User**

   - Create IAM user with S3 access
   - Generate access key and secret key
   - Add permissions: `s3:PutObject`, `s3:GetObject`, `s3:ListBucket`

3. **Configure Environment**
   - Add credentials to `.env`
   - Set bucket name and region

### Dropbox Setup

1. **Create Dropbox App**

   - Go to [Dropbox App Console](https://www.dropbox.com/developers/apps)
   - Create new app
   - Select "Full Dropbox" access

2. **Generate Access Token**

   - In app settings, generate access token
   - Add to `.env` file

3. **Configure Folder Path**
   - Set desired folder path in `.env`

## 📁 Project Structure

```
rtsp/
├── config/
│   └── index.js              # Configuration management
├── controllers/
│   ├── stream.controller.js  # Stream recording logic
│   └── recording.controller.js # Recording management
├── middleware/
│   ├── error-handler.js      # Error handling middleware
│   └── validation.js         # Request validation
├── routes/
│   ├── stream.routes.js      # Stream endpoints
│   ├── recording.routes.js   # Recording endpoints
│   └── health.routes.js      # Health check endpoints
├── services/
│   ├── ffmpeg.service.js     # FFmpeg recording service
│   ├── encryption.service.js # File encryption service
│   └── storage/
│       ├── storage.factory.js      # Storage provider factory
│       ├── google-drive.service.js # Google Drive integration
│       ├── aws-s3.service.js       # AWS S3 integration
│       └── dropbox.service.js      # Dropbox integration
├── utils/
│   ├── logger.js             # Logging utility
│   └── file-manager.js       # File operations
├── public/
│   ├── index.html            # Dashboard HTML
│   ├── styles.css            # Dashboard styles
│   └── app.js                # Dashboard JavaScript
├── recordings/               # Local recordings storage
├── logs/                     # Application logs
├── .env                      # Environment configuration
├── .env.example              # Environment template
├── .gitignore               # Git ignore rules
├── package.json             # Dependencies
├── server.js                # Main application entry
└── README.md                # This file
```

## 🔧 Troubleshooting

### FFmpeg Not Found

```
Error: FFmpeg not found in system PATH
```

**Solution**: Install FFmpeg and ensure it's in your system PATH

### RTSP Connection Failed

```
Error: Failed to connect to RTSP stream
```

**Solutions**:

- Verify RTSP URL is correct
- Check camera is accessible on network
- Ensure camera supports RTSP protocol
- Try using TCP transport (already configured)

### Cloud Upload Failed

```
Error: Failed to upload to cloud storage
```

**Solutions**:

- Verify cloud credentials in `.env`
- Check internet connection
- Ensure sufficient cloud storage space
- Review logs for specific error details

### Port Already in Use

```
Error: Port 3000 is already in use
```

**Solution**: Change `PORT` in `.env` or stop other service using port 3000

### Storage Full

```
Warning: Storage limit exceeded
```

**Solutions**:

- Increase `MAX_STORAGE_GB` in `.env`
- Enable automatic cleanup: `DELETE_OLDEST_ON_FULL=true`
- Manually delete old recordings
- Ensure auto-upload is working

### Encryption Key Error

```
Error: Encryption key must be at least 32 characters
```

**Solution**: Set a 32+ character encryption key in `.env` or disable encryption

## 📝 Development

### Run in Development Mode

```bash
npm run dev
```

### View Logs

```bash
tail -f logs/app.log
```

### Test API with curl

**Start Recording:**

```bash
curl -X POST http://localhost:3000/api/start-stream \
  -H "Content-Type: application/json" \
  -d '{"duration": 5}'
```

**Check Status:**

```bash
curl http://localhost:3000/api/health
```

## 🤝 Production Deployment

### Using PM2

```bash
npm install -g pm2
pm2 start server.js --name rtsp-recorder
pm2 save
pm2 startup
```

### Using Docker

```dockerfile
FROM node:18-alpine
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

## 📄 License

MIT License - feel free to use this project for any purpose.

## 🙏 Acknowledgments

- **FFmpeg** - Powerful multimedia framework
- **Express.js** - Fast, minimalist web framework
- **Winston** - Flexible logging library

## 📧 Support

For issues and questions, please check the logs in `logs/app.log` for detailed error messages.

---

**Happy Recording! 🎥**
