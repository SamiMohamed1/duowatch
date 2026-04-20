# DuoWatch

A real-time video synchronization web app that allows two people to watch movies together online. Users can create or join rooms, sync video playback (play/pause/seek), and chat while watching.

## Features

- Real-time video synchronization between two users
- Chat functionality
- Room-based sessions
- Host controls for video playback
- Partner status indicators
- Automatic sync when users join

## How to Start

### Prerequisites
- Node.js (v16 or higher)
- npm

### Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd duowatch
   ```

2. **Install frontend dependencies**
   ```bash
   npm install
   ```

3. **Install server dependencies**
   ```bash
   cd server
   npm install
   ```

4. **Start the server**
   ```bash
   npm start
   ```
   Server will run on http://localhost:3001

5. **Start the frontend** (in a new terminal)
   ```bash
   cd ..
   npm run dev
   ```
   Frontend will run on http://localhost:5173

6. **Open the app**
   - Go to http://localhost:5173
   - Create or join a room
   - Share the room with someone to watch together!

## Usage

1. Enter a room name and click "Create Room" or enter an existing room ID
2. Share the room ID with your partner
3. Paste a video URL (YouTube, MP4, etc.)
4. Both users can control playback - it syncs automatically
5. Use the chat to communicate while watching
