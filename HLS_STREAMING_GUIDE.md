# 🎬 HLS Live Streaming Feature

Complete guide to using the HLS live streaming capabilities with ngrok public access.

## ✨ Features

- **RTSP to HLS Conversion**: Convert any RTSP stream to HLS format for web playback
- **Low Latency**: 2-second segments for near real-time streaming
- **Public Access**: Automatic ngrok tunnel creation for worldwide access
- **Multiple Streams**: Support for multiple simultaneous streams
- **Beautiful Player**: Video.js-based HTML5 player with controls
- **Share Links**: Easy sharing with auto-generated public URLs

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install @ngrok/ngrok
```

### 2. Get Ngrok Auth Token (Free)

1. Sign up at [ngrok.com](https://dashboard.ngrok.com/signup)
2. Get your auth token from the dashboard
3. Add to `.env`:

```env
ENABLE_NGROK=true
NGROK_AUTHTOKEN=your_token_here
```

### 3. Enable HLS Streaming

Add to `.env`:

```env
# HLS Streaming
ENABLE_HLS_STREAMING=true
HLS_SEGMENT_DURATION=2
HLS_PLAYLIST_SIZE=10
```

### 4. Start the Server

```bash
npm run dev
```

You'll see:

```
🌍 PUBLIC ACCESS ENABLED:
   Dashboard: https://abc123.ngrok.io
   Live Player: https://abc123.ngrok.io/player.html
   API: https://abc123.ngrok.io/api/health
```

## 📡 API Endpoints

### Start HLS Live Stream

```http
POST /api/stream/start
Content-Type: application/json

{
  "rtspUrl": "rtsp://admin:password@192.168.0.161:554/stream",
  "streamKey": "live"  // optional, defaults to "live"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Live stream started successfully",
  "data": {
    "streamKey": "live",
    "playlistUrl": "/hls/live/stream.m3u8",
    "publicPlaylistUrl": "https://abc123.ngrok.io/hls/live/stream.m3u8",
    "publicPlayerUrl": "https://abc123.ngrok.io/player.html?stream=live",
    "rtspUrl": "rtsp://...",
    "status": "starting"
  }
}
```

### Stop HLS Live Stream

```http
POST /api/stream/stop
Content-Type: application/json

{
  "streamKey": "live"  // optional, defaults to "live"
}
```

### Get Stream Status

```http
GET /api/stream/status/live
```

**Response:**

```json
{
  "success": true,
  "data": {
    "active": true,
    "streamKey": "live",
    "status": "streaming",
    "playlistUrl": "/hls/live/stream.m3u8",
    "publicPlaylistUrl": "https://abc123.ngrok.io/hls/live/stream.m3u8",
    "publicPlayerUrl": "https://abc123.ngrok.io/player.html?stream=live",
    "startTime": "2024-01-15T12:00:00.000Z",
    "uptime": 120
  }
}
```

### Get Ngrok Tunnel Status

```http
GET /api/tunnel/status
```

## 🎮 Using the Web Interface

### Option 1: API Testing (curl)

```bash
# Start streaming
curl -X POST http://localhost:3000/api/stream/start \
  -H "Content-Type: application/json" \
  -d '{"rtspUrl":"rtsp://admin:pass@192.168.0.161:554/stream"}'

# Check status
curl http://localhost:3000/api/stream/status/live

# Stop streaming
curl -X POST http://localhost:3000/api/stream/stop \
  -H "Content-Type: application/json" \
  -d '{"streamKey":"live"}'
```

### Option 2: HTML Player

1. Start the stream via API or dashboard
2. Open the player:
   - Local: `http://localhost:3000/player.html`
   - Public: `https://your-ngrok-url.ngrok.io/player.html`
3. The player will automatically load and play the stream

### Option 3: Direct HLS URL

Use the playlist URL in any HLS-compatible player:

- VLC: Media → Open Network Stream
- ffplay: `ffplay http://localhost:3000/hls/live/stream.m3u8`
- OBS: Add Media Source with the playlist URL

## 🌍 Sharing Your Stream

When ngrok is enabled, you get public URLs that work from anywhere:

```
Public Player:
https://abc123.ngrok.io/player.html?stream=live

Share this link with anyone!
```

**Features:**

- ✅ Works from anywhere in the world
- ✅ No port forwarding needed
- ✅ HTTPS secure connection
- ✅ Automatic HLS playback
- ✅ Responsive design (works on mobile)

## 🔧 Advanced Usage

### Multiple Streams

Stream from multiple cameras simultaneously:

```bash
# Camera 1
curl -X POST http://localhost:3000/api/stream/start \
  -d '{"rtspUrl":"rtsp://camera1.local:554/stream","streamKey":"camera1"}'

# Camera 2
curl -X POST http://localhost:3000/api/stream/start \
  -d '{"rtspUrl":"rtsp://camera2.local:554/stream","streamKey":"camera2"}'

# Access:
# http://localhost:3000/player.html?stream=camera1
# http://localhost:3000/player.html?stream=camera2
```

### Custom HLS Settings

Adjust in `.env`:

```env
# Lower latency (smaller segments)
HLS_SEGMENT_DURATION=1
HLS_PLAYLIST_SIZE=5

# Higher quality (larger segments)
HLS_SEGMENT_DURATION=6
HLS_PLAYLIST_SIZE=20
```

### Embedding in Your Website

```html
<iframe
  src="https://your-ngrok-url.ngrok.io/player.html?stream=live"
  width="100%"
  height="500px"
  frameborder="0"
  allowfullscreen
>
</iframe>
```

## 📊 How It Works

```
RTSP Camera → FFmpeg → HLS Segments → Express Static Server → Browser
                ↓
              Ngrok Tunnel (Optional)
                ↓
         Public HTTPS URL
```

**Process:**

1. FFmpeg connects to RTSP stream
2. Converts to H.264 video + AAC audio
3. Creates HLS playlist (.m3u8) and segments (.ts files)
4. Express serves files from `/hls/` directory
5. Video.js player in browser plays HLS stream
6. Ngrok creates public tunnel (if enabled)

## 🔒 Security Considerations

### Local Network Only (Default)

```env
ENABLE_NGROK=false
```

- ✅ Most secure
- ❌ Only accessible on local network

### Ngrok Public Access

```env
ENABLE_NGROK=true
```

- ✅ Accessible from anywhere
- ⚠️ Anyone with URL can access
- 💡 Consider adding authentication

### Adding Authentication (Optional)

Add this middleware in `server.js`:

```javascript
// Basic authentication for /hls and /player.html
app.use(["/hls", "/player.html"], (req, res, next) => {
  const auth = req.headers.authorization;
  const token = "your-secret-token";

  if (auth === `Bearer ${token}`) {
    next();
  } else {
    res.status(401).json({ error: "Unauthorized" });
  }
});
```

## 🐛 Troubleshooting

### Stream Not Starting

```bash
# Check FFmpeg is installed
ffmpeg -version

# Check RTSP URL is accessible
ffplay rtsp://your-camera-url

# Check logs
tail -f logs/app.log
```

### Player Shows Error

1. Check stream is active: `GET /api/stream/status/live`
2. Check HLS files exist: `ls public/hls/live/`
3. Check browser console for errors
4. Try refreshing the player

### Ngrok Not Working

```bash
# Verify auth token
echo $NGROK_AUTHTOKEN

# Check if ngrok is running
curl http://localhost:4040/api/tunnels

# Check server logs
tail -f logs/app.log | grep ngrok
```

### High Latency

Reduce segment duration:

```env
HLS_SEGMENT_DURATION=1  # 1 second segments
```

Trade-off: More segments = more overhead

## 📈 Performance Tips

1. **Encoding Preset**: Change in `hls.service.js`

   ```javascript
   '-preset', 'ultrafast',  // Faster encoding, larger files
   '-preset', 'veryfast',   // Balanced (default)
   '-preset', 'fast',       // Better compression, slower
   ```

2. **Video Bitrate**: Adjust for quality vs bandwidth

   ```javascript
   '-b:v', '1000k',  // Lower quality, less bandwidth
   '-b:v', '2000k',  // Balanced (default)
   '-b:v', '4000k',  // Higher quality, more bandwidth
   ```

3. **Resolution Scaling**:
   ```javascript
   '-vf', 'scale=1280:720',  // 720p
   '-vf', 'scale=1920:1080', // 1080p
   ```

## 🎯 Use Cases

- **Remote Monitoring**: Watch cameras from anywhere
- **Live Events**: Stream events to audience
- **Security**: Monitor premises remotely
- **Demo/Testing**: Show RTSP streams to clients
- **Integration**: Embed streams in web apps

## 📚 Resources

- [HLS Specification](https://datatracker.ietf.org/doc/html/rfc8216)
- [FFmpeg HLS Documentation](https://ffmpeg.org/ffmpeg-formats.html#hls-2)
- [Video.js Documentation](https://videojs.com/)
- [Ngrok Documentation](https://ngrok.com/docs)

---

**🎉 You now have a complete HLS streaming system!**

Access from anywhere and share your camera streams with the world! 🌍
