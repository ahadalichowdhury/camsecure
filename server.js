/**
 * RTSP Recording System - Main Server
 * Production-grade backend for smart RTSP camera recording, HLS live streaming, and cloud storage
 */

import compression from 'compression';
import cors from 'cors';
import { CronJob } from 'cron';
import express from 'express';
import rateLimit from 'express-rate-limit';
import fs from 'fs-extra';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import config, { validateConfig } from './config/index.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import * as ngrokService from './services/ngrok.service.js';
import { connectDatabase } from './utils/db.js';
import { cleanupOldRecordings, ensureRecordingsDir } from './utils/file-manager.js';
import { logError, logInfo } from './utils/logger.js';

// Import routes
import authRoutes from './routes/auth.routes.js';
import cameraRoutes from './routes/camera.routes.js';
import healthRoutes from './routes/health.routes.js';
import recordingRoutes from './routes/recording.routes.js';
import streamRoutes from './routes/stream.routes.js';
import streamingRoutes from './routes/streaming.routes.js';

// Get current directory path (ES module compatible)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Express app
const app = express();

/**
 * Initialize application
 */
async function initializeApp() {
  try {
    // Validate configuration
    validateConfig();
    logInfo('✅ Configuration validated');

    // Connect to database
    await connectDatabase();

    // Ensure required directories exist
    await ensureRecordingsDir();
    
    // Ensure HLS directory exists
    await fs.ensureDir(config.paths.hls);
    logInfo(`📁 HLS directory ready: ${config.paths.hls}`);

    // Security middleware
    app.use(helmet({
      contentSecurityPolicy: false, // Disable for development/HLS playback
      crossOriginEmbedderPolicy: false,
    }));

    // CORS middleware
    app.use(cors());

    // Compression middleware
    app.use(compression());

    // Body parsing middleware
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));

    // Rate limiting
    const limiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100, // Limit each IP to 100 requests per windowMs
      message: 'Too many requests from this IP, please try again later',
    });
    app.use('/api/', limiter);

    // Serve static files from public directory
    app.use(express.static(path.join(__dirname, 'public')));
    
    // Serve HLS files with proper CORS headers
    app.use('/hls', cors(), express.static(config.paths.hls, {
      setHeaders: (res) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    }));

    // API Routes
    app.use('/api', authRoutes);        // Authentication
    app.use('/api', cameraRoutes);      // Camera management
    app.use('/api', streamRoutes);      // Recording control
    app.use('/api', streamingRoutes);   // HLS streaming
    app.use('/api', recordingRoutes);   // Recordings API
    app.use('/api', healthRoutes);      // Health check

    // Root endpoint
    app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    });

    // 404 handler
    app.use(notFoundHandler);

    // Global error handler
    app.use(errorHandler);

    // Setup cleanup cron job
    setupCleanupCronJob();

    logInfo('✅ Application initialized successfully');
  } catch (error) {
    logError('Application initialization', error);
    throw error;
  }
}

/**
 * Setup automatic cleanup cron job
 */
function setupCleanupCronJob() {
  const intervalHours = config.storage.cleanupIntervalHours;
  
  // Run cleanup every N hours
  // Cron pattern: minute hour * * *
  const cronPattern = `0 */${intervalHours} * * *`;
  
  const cleanupJob = new CronJob(cronPattern, async () => {
    logInfo('🔄 Running scheduled cleanup job...');
    try {
      await cleanupOldRecordings();
    } catch (error) {
      logError('Cleanup cron job', error);
    }
  });

  cleanupJob.start();
  logInfo(`⏰ Cleanup cron job scheduled (every ${intervalHours} hour(s))`);
}

/**
 * Start server
 */
async function startServer() {
  try {
    await initializeApp();

    const PORT = config.server.port;
    
    app.listen(PORT, async () => {
      console.log('\n╔═══════════════════════════════════════════════════════════╗');
      console.log('║                                                           ║');
      console.log('║           🎥 RTSP Recording System Started 🎥            ║');
      console.log('║                                                           ║');
      console.log('╚═══════════════════════════════════════════════════════════╝\n');
      logInfo(`🚀 Server running on port ${PORT}`);
      logInfo(`🌍 Environment: ${config.server.env}`);
      logInfo(`📂 Recordings path: ${config.paths.recordings}`);
      logInfo(`📡 HLS path: ${config.paths.hls}`);
      logInfo(`☁️  Storage provider: ${config.storage.provider}`);
      logInfo(`🔒 Encryption: ${config.encryption.enabled ? 'Enabled' : 'Disabled'}`);
      logInfo(`📊 Dashboard: http://localhost:${PORT}`);
      logInfo(`🎬 Live Player: http://localhost:${PORT}/player.html`);
      logInfo(`💚 Health check: http://localhost:${PORT}/api/health`);
      
      // Start ngrok tunnel if enabled
      if (config.ngrok.enabled) {
        try {
          const publicUrl = await ngrokService.startNgrokTunnel(PORT);
          logInfo(`\n🌍 PUBLIC ACCESS ENABLED:`);
          logInfo(`   Dashboard: ${publicUrl}`);
          logInfo(`   Live Player: ${publicUrl}/player.html`);
          logInfo(`   API: ${publicUrl}/api/health\n`);
        } catch (error) {
          logError('Ngrok tunnel', error);
          logInfo(`⚠️  Ngrok tunnel failed. Server still accessible locally.\n`);
        }
      } else {
        logInfo(`\n💡 Tip: Enable ngrok in .env to get public access\n`);
      }
    });
  } catch (error) {
    logError('Server startup', error);
    process.exit(1);
  }
}

/**
 * Graceful shutdown handler
 */
async function gracefulShutdown(signal) {
  logInfo(`\n⚠️  ${signal} received. Starting graceful shutdown...`);
  
  try {
    // Stop any active recordings
    const { stopAllRecordings } = await import('./services/ffmpeg.service.js');
    await stopAllRecordings();
    logInfo('✅ All recordings stopped');
    
    // Stop any active HLS streams
    const { stopAllStreams } = await import('./services/hls.service.js');
    await stopAllStreams();
    logInfo('✅ All HLS streams stopped');
    
    // Stop ngrok tunnel
    if (ngrokService.isTunnelActive()) {
      await ngrokService.stopNgrokTunnel();
      logInfo('✅ Ngrok tunnel closed');
    }
    
    // Exit process
    logInfo('✅ Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    logError('Graceful shutdown', error);
    process.exit(1);
  }
}

// Handle process signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logError('Uncaught Exception', error);
  gracefulShutdown('uncaughtException');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logError('Unhandled Rejection', new Error(reason));
  gracefulShutdown('unhandledRejection');
});

// Start the server
startServer();

export default app;

