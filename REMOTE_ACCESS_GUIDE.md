# 🌍 Remote Access Setup Guide

## Quick Option: Use Ngrok (Free, 5 minutes setup)

### 1. Install Ngrok

```bash
# macOS
brew install ngrok

# Or download from https://ngrok.com/download
```

### 2. Sign up for free account

```bash
# Go to https://dashboard.ngrok.com/signup
# Get your auth token
ngrok config add-authtoken YOUR_TOKEN_HERE
```

### 3. Start your server

```bash
cd /Users/s.m.ahadalichowdhury/Downloads/project/rtsp
npm run dev
```

### 4. In another terminal, expose with Ngrok

```bash
ngrok http 3000
```

### 5. Access from anywhere!

```
Ngrok will show:
Forwarding: https://abc123.ngrok.io -> http://localhost:3000

Open https://abc123.ngrok.io in any browser worldwide!
```

## ⚠️ Important Notes:

### Camera Access:

- Camera (192.168.0.161) must be on SAME network as server
- You can access dashboard from anywhere
- But recordings only happen when server and camera are on same network

### For True Remote Recording:

- Camera needs public IP or DDNS
- Or use cloud VPS in same location as camera
- Or use VPN tunnel

## Production Setup (Cloud Deployment)

### Option A: Deploy to Railway (Easiest)

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Deploy
railway up
```

### Option B: Deploy to DigitalOcean

1. Create droplet (Ubuntu 22.04)
2. Install Node.js and FFmpeg
3. Clone your code
4. Run with PM2
5. Setup nginx reverse proxy
6. Add SSL with Let's Encrypt

### Option C: Deploy to AWS EC2

Similar to DigitalOcean but using AWS services.

## Security Considerations:

- Use HTTPS (not HTTP) for production
- Add authentication to dashboard
- Restrict API access with API keys
- Use firewall rules
- Don't expose RTSP ports publicly
