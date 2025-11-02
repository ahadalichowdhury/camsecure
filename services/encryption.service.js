/**
 * Encryption Service
 * Provides AES-256 encryption/decryption for video files
 */

import crypto from 'crypto';
import fs from 'fs-extra';
import path from 'path';
import config from '../config/index.js';
import { logInfo, logError } from '../utils/logger.js';

const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16;

/**
 * Check if encryption is enabled
 * @returns {boolean}
 */
export function isEncryptionEnabled() {
  return config.encryption.enabled && config.encryption.key.length >= 32;
}

/**
 * Generate encryption key from config
 * @returns {Buffer} 32-byte encryption key
 */
function getEncryptionKey() {
  if (!config.encryption.key || config.encryption.key.length < 32) {
    throw new Error('Encryption key must be at least 32 characters');
  }
  // Use first 32 characters as key
  return Buffer.from(config.encryption.key.substring(0, 32), 'utf-8');
}

/**
 * Encrypt a file
 * @param {string} inputPath - Path to file to encrypt
 * @param {string} outputPath - Path for encrypted file (optional)
 * @returns {Promise<string>} Path to encrypted file
 */
export async function encryptFile(inputPath, outputPath = null) {
  if (!isEncryptionEnabled()) {
    logInfo('🔓 Encryption disabled, skipping encryption');
    return inputPath;
  }

  try {
    // Generate output path if not provided
    if (!outputPath) {
      const parsed = path.parse(inputPath);
      outputPath = path.join(parsed.dir, `${parsed.name}.encrypted${parsed.ext}`);
    }

    const key = getEncryptionKey();
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    // Create read and write streams
    const input = fs.createReadStream(inputPath);
    const output = fs.createWriteStream(outputPath);

    // Write IV at the beginning of the file
    output.write(iv);

    return new Promise((resolve, reject) => {
      input
        .pipe(cipher)
        .pipe(output)
        .on('finish', () => {
          logInfo(`🔒 File encrypted: ${path.basename(outputPath)}`);
          resolve(outputPath);
        })
        .on('error', reject);
    });
  } catch (error) {
    logError('encryptFile', error);
    throw error;
  }
}

/**
 * Decrypt a file
 * @param {string} inputPath - Path to encrypted file
 * @param {string} outputPath - Path for decrypted file (optional)
 * @returns {Promise<string>} Path to decrypted file
 */
export async function decryptFile(inputPath, outputPath = null) {
  if (!isEncryptionEnabled()) {
    return inputPath;
  }

  try {
    // Generate output path if not provided
    if (!outputPath) {
      const parsed = path.parse(inputPath);
      outputPath = path.join(parsed.dir, `${parsed.name}.decrypted${parsed.ext}`);
    }

    const key = getEncryptionKey();

    // Read IV from the beginning of the file
    const fd = await fs.open(inputPath, 'r');
    const iv = Buffer.alloc(IV_LENGTH);
    await fs.read(fd, iv, 0, IV_LENGTH, 0);
    await fs.close(fd);

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);

    // Create read and write streams (skip IV bytes)
    const input = fs.createReadStream(inputPath, { start: IV_LENGTH });
    const output = fs.createWriteStream(outputPath);

    return new Promise((resolve, reject) => {
      input
        .pipe(decipher)
        .pipe(output)
        .on('finish', () => {
          logInfo(`🔓 File decrypted: ${path.basename(outputPath)}`);
          resolve(outputPath);
        })
        .on('error', reject);
    });
  } catch (error) {
    logError('decryptFile', error);
    throw error;
  }
}

/**
 * Encrypt buffer data
 * @param {Buffer} buffer - Data to encrypt
 * @returns {Buffer} Encrypted data with IV prepended
 */
export function encryptBuffer(buffer) {
  if (!isEncryptionEnabled()) {
    return buffer;
  }

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  return Buffer.concat([iv, encrypted]);
}

/**
 * Decrypt buffer data
 * @param {Buffer} buffer - Encrypted data with IV prepended
 * @returns {Buffer} Decrypted data
 */
export function decryptBuffer(buffer) {
  if (!isEncryptionEnabled()) {
    return buffer;
  }

  const key = getEncryptionKey();
  const iv = buffer.slice(0, IV_LENGTH);
  const encrypted = buffer.slice(IV_LENGTH);
  
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

export default {
  isEncryptionEnabled,
  encryptFile,
  decryptFile,
  encryptBuffer,
  decryptBuffer,
};

