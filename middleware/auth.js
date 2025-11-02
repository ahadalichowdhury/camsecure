/**
 * Authentication Middleware
 * JWT token validation and user authentication
 */

import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { logError } from '../utils/logger.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '30d';

/**
 * Generate JWT token
 * @param {Object} payload - Data to encode in token
 * @returns {string} JWT token
 */
export function generateToken(payload) {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

/**
 * Verify JWT token
 * @param {string} token - JWT token
 * @returns {Object} Decoded payload
 */
export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

/**
 * Authentication middleware
 * Protects routes that require authentication
 */
export async function authenticate(req, res, next) {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'No token provided. Please log in.',
      });
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    const decoded = verifyToken(token);
    
    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token. Please log in again.',
      });
    }

    // Get user from database
    const user = await User.findById(decoded.userId);
    
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'User not found or inactive.',
      });
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    logError('Authentication middleware', error);
    res.status(401).json({
      success: false,
      message: 'Authentication failed.',
    });
  }
}

/**
 * Optional authentication
 * Attaches user if token is valid, but doesn't block the request
 */
export async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = verifyToken(token);
      
      if (decoded) {
        const user = await User.findById(decoded.userId);
        if (user && user.isActive) {
          req.user = user;
        }
      }
    }
    
    next();
  } catch (error) {
    // Silent fail for optional auth
    next();
  }
}

/**
 * Check user subscription/plan limits
 */
export function checkSubscription(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.',
    });
  }

  const { subscription } = req.user;
  
  if (subscription.status === 'expired') {
    return res.status(403).json({
      success: false,
      message: 'Your subscription has expired. Please renew to continue using the service.',
    });
  }

  if (subscription.status === 'inactive') {
    return res.status(403).json({
      success: false,
      message: 'Your account is inactive. Please contact support.',
    });
  }

  next();
}

/**
 * Check API key authentication
 */
export async function authenticateApiKey(req, res, next) {
  try {
    const apiKey = req.headers['x-api-key'] || req.query.apiKey;
    
    if (!apiKey) {
      return res.status(401).json({
        success: false,
        message: 'API key required.',
      });
    }

    const user = await User.findOne({ apiKey, isActive: true });
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid API key.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    logError('API key authentication', error);
    res.status(401).json({
      success: false,
      message: 'Authentication failed.',
    });
  }
}

export default {
  generateToken,
  verifyToken,
  authenticate,
  optionalAuth,
  checkSubscription,
  authenticateApiKey,
};

