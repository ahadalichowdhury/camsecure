/**
 * Authentication Controller
 * Handles user registration, login, and account management
 */

import { generateToken } from '../middleware/auth.js';
import User from '../models/User.js';
import { logError, logInfo } from '../utils/logger.js';

/**
 * Register new user
 * @route POST /api/auth/register
 */
export async function register(req, res, next) {
  try {
    const { email, password, name } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered.',
      });
    }

    // Create new user
    const user = new User({
      email,
      password,
      name,
      plan: 'free',
      subscription: {
        status: 'trial',
        startDate: new Date(),
        endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days trial
      },
    });

    await user.save();

    // Generate API key
    user.generateApiKey();
    await user.save();

    // Generate JWT token
    const token = generateToken({ userId: user._id });

    logInfo(`New user registered: ${email}`);

    res.status(201).json({
      success: true,
      message: 'Registration successful!',
      data: {
        user,
        token,
        apiKey: user.apiKey,
      },
    });
  } catch (error) {
    logError('User registration', error);
    next(error);
  }
}

/**
 * Login user
 * @route POST /api/auth/login
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    // Find user with password field
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive. Please contact support.',
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate token
    const token = generateToken({ userId: user._id });

    // Remove password from response
    user.password = undefined;

    logInfo(`User logged in: ${email}`);

    res.status(200).json({
      success: true,
      message: 'Login successful!',
      data: {
        user,
        token,
        apiKey: user.apiKey,
      },
    });
  } catch (error) {
    logError('User login', error);
    next(error);
  }
}

/**
 * Get current user profile
 * @route GET /api/auth/me
 */
export async function getProfile(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    
    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    logError('Get profile', error);
    next(error);
  }
}

/**
 * Update user profile
 * @route PUT /api/auth/profile
 */
export async function updateProfile(req, res, next) {
  try {
    const { name } = req.body;
    
    const user = await User.findById(req.user._id);
    
    if (name) user.name = name;
    
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: { user },
    });
  } catch (error) {
    logError('Update profile', error);
    next(error);
  }
}

/**
 * Change password
 * @route POST /api/auth/change-password
 */
export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');
    
    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    logInfo(`Password changed for user: ${user.email}`);

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    logError('Change password', error);
    next(error);
  }
}

/**
 * Generate new API key
 * @route POST /api/auth/regenerate-api-key
 */
export async function regenerateApiKey(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    
    user.generateApiKey();
    await user.save();

    res.status(200).json({
      success: true,
      message: 'API key regenerated successfully',
      data: {
        apiKey: user.apiKey,
      },
    });
  } catch (error) {
    logError('Regenerate API key', error);
    next(error);
  }
}

export default {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
  regenerateApiKey,
};

