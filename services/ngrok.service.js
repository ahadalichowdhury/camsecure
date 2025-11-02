/**
 * Ngrok Tunnel Service
 * Creates secure public tunnels for local server
 */

import ngrok from '@ngrok/ngrok';
import config from '../config/index.js';
import { logError, logInfo } from '../utils/logger.js';

let activeTunnel = null;
let publicUrl = null;

/**
 * Start ngrok tunnel
 * @param {number} port - Local port to expose
 * @returns {Promise<string>} Public URL
 */
export async function startNgrokTunnel(port = null) {
  const targetPort = port || config.server.port;

  try {
    if (activeTunnel) {
      logInfo('⚠️  Ngrok tunnel already active');
      return publicUrl;
    }

    logInfo('🔄 Creating ngrok tunnel...');

    // Start ngrok tunnel
    const listener = await ngrok.forward({
      addr: targetPort,
      authtoken_from_env: true, // Uses NGROK_AUTHTOKEN from env
    });

    publicUrl = listener.url();
    activeTunnel = listener;

    logInfo('✅ Ngrok tunnel created successfully');
    logInfo(`🌍 Public URL: ${publicUrl}`);
    
    return publicUrl;
  } catch (error) {
    // If no auth token, provide helpful message
    if (error.message.includes('authtoken')) {
      logError('Ngrok', new Error('Ngrok authtoken not found. Please set NGROK_AUTHTOKEN in .env or run: ngrok config add-authtoken YOUR_TOKEN'));
    } else {
      logError('startNgrokTunnel', error);
    }
    throw error;
  }
}

/**
 * Stop ngrok tunnel
 * @returns {Promise<void>}
 */
export async function stopNgrokTunnel() {
  try {
    if (!activeTunnel) {
      logInfo('No active ngrok tunnel to stop');
      return;
    }

    await activeTunnel.close();
    activeTunnel = null;
    publicUrl = null;

    logInfo('⏹️  Ngrok tunnel closed');
  } catch (error) {
    logError('stopNgrokTunnel', error);
    throw error;
  }
}

/**
 * Get public URL
 * @returns {string|null} Public URL or null if not active
 */
export function getPublicUrl() {
  return publicUrl;
}

/**
 * Check if tunnel is active
 * @returns {boolean}
 */
export function isTunnelActive() {
  return activeTunnel !== null;
}

/**
 * Get tunnel status
 * @returns {Object} Tunnel status information
 */
export function getTunnelStatus() {
  return {
    active: activeTunnel !== null,
    publicUrl: publicUrl,
    localPort: config.server.port,
  };
}

export default {
  startNgrokTunnel,
  stopNgrokTunnel,
  getPublicUrl,
  isTunnelActive,
  getTunnelStatus,
};

