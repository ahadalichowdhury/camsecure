/**
 * Frontend Dashboard JavaScript
 * Handles UI interactions and API communication
 */

const API_BASE = '/api';

// Initialize dashboard on page load
document.addEventListener('DOMContentLoaded', () => {
    loadSystemStatus();
    loadRecordings();
    loadStorageInfo();
    
    // Auto-refresh every 10 seconds
    setInterval(() => {
        loadSystemStatus();
        loadStorageInfo();
    }, 10000);
});

/**
 * Load system status
 */
async function loadSystemStatus() {
    try {
        const response = await fetch(`${API_BASE}/health`);
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('systemStatus').textContent = 'Online';
            document.getElementById('statusDot').className = 'status-dot online';
            
            const details = `
                <p><strong>Uptime:</strong> ${data.uptime.formatted}</p>
                <p><strong>Platform:</strong> ${data.system.platform} ${data.system.arch}</p>
                <p><strong>Memory:</strong> ${data.process.memory.heapUsed} / ${data.process.memory.heapTotal}</p>
            `;
            document.getElementById('statusDetails').innerHTML = details;
            
            // Update active recordings
            if (data.recordings.active > 0) {
                loadActiveRecordings();
            } else {
                document.getElementById('activeRecordingStatus').innerHTML = 
                    '<p class="no-recording">No active recordings</p>';
            }
        }
    } catch (error) {
        document.getElementById('systemStatus').textContent = 'Offline';
        document.getElementById('statusDot').className = 'status-dot offline';
        console.error('Failed to load system status:', error);
    }
}

/**
 * Load active recordings
 */
async function loadActiveRecordings() {
    try {
        const response = await fetch(`${API_BASE}/stream/status`);
        const data = await response.json();
        
        if (data.success && data.data.activeRecordings.length > 0) {
            const recordings = data.data.activeRecordings;
            const html = recordings.map(rec => `
                <div class="active-recording">
                    <p><strong>📹 Recording:</strong> ${rec.outputPath}</p>
                    <p><strong>Elapsed:</strong> ${rec.elapsedMinutes} / ${rec.duration} minutes</p>
                </div>
            `).join('');
            document.getElementById('activeRecordingStatus').innerHTML = html;
        }
    } catch (error) {
        console.error('Failed to load active recordings:', error);
    }
}

/**
 * Start recording
 */
async function startRecording() {
    const rtspUrl = document.getElementById('rtspUrl').value;
    const duration = document.getElementById('duration').value;
    
    const body = {};
    if (rtspUrl) body.rtspUrl = rtspUrl;
    if (duration) body.duration = parseInt(duration);
    
    try {
        document.getElementById('startBtn').disabled = true;
        
        const response = await fetch(`${API_BASE}/start-stream`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('✅ Recording started successfully!', 'success');
            setTimeout(() => {
                loadActiveRecordings();
                loadRecordings();
            }, 1000);
        } else {
            showToast('❌ ' + data.message, 'error');
        }
    } catch (error) {
        showToast('❌ Failed to start recording', 'error');
        console.error(error);
    } finally {
        document.getElementById('startBtn').disabled = false;
    }
}

/**
 * Stop recording
 */
async function stopRecording() {
    const rtspUrl = document.getElementById('rtspUrl').value;
    
    try {
        document.getElementById('stopBtn').disabled = true;
        
        const response = await fetch(`${API_BASE}/stop-stream`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rtspUrl: rtspUrl || undefined })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('⏹️ Recording stopped successfully!', 'success');
            setTimeout(() => {
                loadActiveRecordings();
                loadRecordings();
            }, 1000);
        } else {
            showToast('❌ ' + data.message, 'error');
        }
    } catch (error) {
        showToast('❌ Failed to stop recording', 'error');
        console.error(error);
    } finally {
        document.getElementById('stopBtn').disabled = false;
    }
}

/**
 * Load recordings list
 */
async function loadRecordings() {
    try {
        const response = await fetch(`${API_BASE}/list-recordings`);
        const data = await response.json();
        
        if (data.success) {
            const recordings = data.data.recordings;
            const listEl = document.getElementById('recordingsList');
            
            if (recordings.length === 0) {
                listEl.innerHTML = '<p class="no-data">No recordings found</p>';
                return;
            }
            
            const html = recordings.map(rec => `
                <div class="recording-item">
                    <div class="recording-info">
                        <h4>📹 ${rec.filename}</h4>
                        <p class="meta">Size: ${rec.sizeInMB} MB | Created: ${new Date(rec.created).toLocaleString()}</p>
                    </div>
                    <div class="recording-actions">
                        <button class="btn btn-sm btn-primary" onclick="uploadRecording('${rec.id}')">
                            ☁️ Upload
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteRecording('${rec.id}', '${rec.filename}')">
                            🗑️ Delete
                        </button>
                    </div>
                </div>
            `).join('');
            
            listEl.innerHTML = html;
        }
    } catch (error) {
        document.getElementById('recordingsList').innerHTML = 
            '<p class="error">Failed to load recordings</p>';
        console.error(error);
    }
}

/**
 * Upload recording to cloud
 */
async function uploadRecording(id) {
    try {
        showToast('☁️ Uploading...', 'info');
        
        const response = await fetch(`${API_BASE}/upload/${id}`, {
            method: 'POST'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('✅ Upload successful!', 'success');
            loadStorageInfo();
        } else {
            showToast('❌ Upload failed: ' + data.message, 'error');
        }
    } catch (error) {
        showToast('❌ Upload failed', 'error');
        console.error(error);
    }
}

/**
 * Delete recording
 */
async function deleteRecording(id, filename) {
    if (!confirm(`Delete recording: ${filename}?`)) return;
    
    try {
        const response = await fetch(`${API_BASE}/recordings/${id}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('🗑️ Recording deleted', 'success');
            loadRecordings();
            loadStorageInfo();
        } else {
            showToast('❌ Delete failed', 'error');
        }
    } catch (error) {
        showToast('❌ Delete failed', 'error');
        console.error(error);
    }
}

/**
 * Load storage information
 */
async function loadStorageInfo() {
    try {
        // Local storage
        const localResponse = await fetch(`${API_BASE}/list-recordings`);
        const localData = await localResponse.json();
        
        if (localData.success) {
            const storage = localData.data.storage;
            document.getElementById('localStorageInfo').innerHTML = `
                <p><strong>Files:</strong> ${storage.fileCount}</p>
                <p><strong>Size:</strong> ${storage.gb} GB</p>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${(storage.gb / 50 * 100).toFixed(0)}%"></div>
                </div>
                <p class="small">${storage.gb} / 50 GB used</p>
            `;
        }
        
        // Cloud storage
        try {
            const cloudResponse = await fetch(`${API_BASE}/storage/info`);
            const cloudData = await cloudResponse.json();
            
            if (cloudData.success) {
                const info = cloudData.data;
                const percent = parseFloat(info.percentUsed || 0);
                document.getElementById('cloudStorageInfo').innerHTML = `
                    <p><strong>Used:</strong> ${info.used} GB</p>
                    <p><strong>Available:</strong> ${info.available || info.allocated} GB</p>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${percent}%"></div>
                    </div>
                    <p class="small">${percent}% used</p>
                `;
            }
        } catch (cloudError) {
            document.getElementById('cloudStorageInfo').innerHTML = 
                '<p class="small">Cloud storage not configured</p>';
        }
    } catch (error) {
        console.error('Failed to load storage info:', error);
    }
}

/**
 * Load cloud files
 */
async function loadCloudStorage() {
    try {
        const response = await fetch(`${API_BASE}/storage/files`);
        const data = await response.json();
        
        if (data.success) {
            const files = data.data.files;
            const section = document.getElementById('cloudFilesSection');
            const listEl = document.getElementById('cloudFilesList');
            
            if (files.length === 0) {
                listEl.innerHTML = '<p class="no-data">No cloud files found</p>';
            } else {
                const html = files.map(file => `
                    <div class="cloud-file-item">
                        <h4>☁️ ${file.name}</h4>
                        <p class="meta">Size: ${file.sizeInMB || 'N/A'} MB</p>
                    </div>
                `).join('');
                listEl.innerHTML = html;
            }
            
            section.style.display = 'block';
        }
    } catch (error) {
        showToast('❌ Failed to load cloud files', 'error');
        console.error(error);
    }
}

/**
 * Hide cloud files section
 */
function hideCloudFiles() {
    document.getElementById('cloudFilesSection').style.display = 'none';
}

/**
 * Cleanup old recordings
 */
async function cleanupRecordings() {
    if (!confirm('Delete old recordings to free up space?')) return;
    
    try {
        showToast('🧹 Cleaning up...', 'info');
        
        const response = await fetch(`${API_BASE}/recordings/cleanup`, {
            method: 'POST'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast(`✅ Cleanup completed. Deleted ${data.deletedCount} file(s)`, 'success');
            loadRecordings();
            loadStorageInfo();
        }
    } catch (error) {
        showToast('❌ Cleanup failed', 'error');
        console.error(error);
    }
}

/**
 * Refresh recordings
 */
function refreshRecordings() {
    loadSystemStatus();
    loadRecordings();
    loadStorageInfo();
    showToast('🔄 Refreshed', 'info');
}

/**
 * Show toast notification
 */
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    
    setTimeout(() => {
        toast.className = 'toast';
    }, 3000);
}

