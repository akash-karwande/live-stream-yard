# StreamYard (RTMP Streaming PoC)

A minimal proof-of-concept that captures camera/mic in the browser, transports the recorded chunks to a Node.js server over Socket.IO, and pipes them into FFmpeg which re-encodes and pushes the live stream to an RTMP endpoint (e.g., YouTube Live).

- Server: Node.js + Express + Socket.IO + FFmpeg (spawned as a child process)
- Client: getUserMedia + MediaRecorder + Socket.IO client
- Output: RTMP (FLV container, H.264 video, AAC audio)

## Project Structure

- index.js — Express server, Socket.IO, FFmpeg process and piping
- public/
  - index.html — basic UI with a video preview and start button
  - script.js — captures media, uses MediaRecorder, emits chunks via Socket.IO
- Dockerfile — Ubuntu-based image with Node 18, FFmpeg, Nodemon
- docker-compose.yml — runs the app container, binds source, exposes port 8080
- package.json — dependencies and dev script

## How It Works

1. Browser prompts for camera and microphone access via navigator.mediaDevices.getUserMedia.
2. The preview video element shows the local stream.
3. On "Start", MediaRecorder starts producing small media chunks periodically (timeslice = 25 ms).
4. Each chunk is emitted to the server using Socket.IO under the binaryData event.
5. The Node server writes these chunks to FFmpeg’s stdin.
6. FFmpeg re-encodes and pushes the live output to the configured RTMP URL.

## Packages Used and Why

NPM dependencies:
- express (^5.1.0)
  - Serves the static frontend (public/) and hosts the Socket.IO server endpoint (/socket.io/socket.io.js).
  - Provides the HTTP server used by Socket.IO.
- socket.io (^4.8.3)
  - Real-time transport between browser and server.
  - Carries the media chunks (binaryData) from the client to the server with low latency.
- nodemon (^3.1.11) [devDependency]
  - Restarts the Node process automatically on file changes during development.

Node.js core modules used (no install required):
- http — Creates the HTTP server that Express and Socket.IO attach to.
- path — Resolves filesystem paths for serving static assets.
- child_process (spawn) — Launches FFmpeg as a subprocess and streams data via stdin.

Runtime/system dependency:
- FFmpeg — The media workhorse. Reads chunks from stdin, transcodes to H.264/AAC, and publishes to RTMP (FLV).

Client-side browser APIs/libraries:
- getUserMedia — Captures camera and microphone.
- MediaRecorder — Produces encoded media chunks in (typically) WebM (VP8/Opus) by default.
- HTMLVideoElement — Local preview of the captured stream.
- Socket.IO client — Delivered from the server at /socket.io/socket.io.js.

## FFmpeg Command Explained

The server starts FFmpeg with the following options (abridged for clarity):

- -i - — Read input from stdin (the chunks arriving from the browser).
- -c:v libx264 — Re-encode video to H.264.
- -preset ultrafast — Very fast encoding at the expense of compression efficiency (low latency).
- -tune zerolatency — Tune for low-latency streaming.
- -r 25 — Target frame rate (25 fps).
- -g 50 — GOP size (keyframe every 2 seconds at 25 fps).
- -keyint_min 25 — Minimum distance between keyframes.
- -crf 25 — Constant Rate Factor (quality/bitrate tradeoff).
- -pix_fmt yuv420p — Pixel format broadly compatible with players.
- -sc_threshold 0 — Disable scene-cut keyframes (consistent GOP).
- -profile:v main -level 3.1 — Encoder profile/level for compatibility.
- -c:a aac — Re-encode audio to AAC.
- -b:a 128k — Audio bitrate.
- -ar 32000 — Audio sample rate (as configured by 128000/4).
- -f flv — Output container format for RTMP.
- rtmp://a.rtmp.youtube.com/live2/<stream-key> — Destination RTMP endpoint.

Notes:
- MediaRecorder defaults to WebM (VP8/Opus) in most browsers. FFmpeg can decode WebM from stdin and re-encode to H.264/AAC for RTMP/FLV.
- For stricter control you can set a specific mimeType on MediaRecorder (browser support varies).

## Running Locally

Prerequisites:
- Node.js 18+
- FFmpeg installed and on PATH

Install dependencies:
- npm install

Start the server (dev with auto-reload):
- npm run dev

Open the app:
- http://localhost:8080
- Allow camera/mic permissions.
- Click "Start" to begin sending chunks to the server (which FFmpeg pushes to RTMP).

Configuration:
- The RTMP URL and key are currently hard-coded in index.js. Replace with your own endpoint before streaming.
  Example (YouTube):
  rtmp://a.rtmp.youtube.com/live2/YOUR-STREAM-KEY

Recommended: move the RTMP URL/key to an environment variable instead of hard-coding.

## Running with Docker

Build and run:
- docker compose up --build

This will:
- Build an Ubuntu-based image with Node 18, FFmpeg, and Nodemon.
- Mount your project into /home/app.
- Expose port 8080.

Visit http://localhost:8080 after the container is up.

## License

ISC (per package.json)