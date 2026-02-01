import express from 'express';
import {createServer} from 'http';
import {Server} from 'socket.io';
import cors from 'cors';
import {config} from './config.js';
import {initRateLimiter} from './rateLimit.js';
import {setupRoomEvents} from './events/roomEvents.js';
import {setupReadyEvents} from './events/readyEvents.js';
import {setupPlayerEvents} from './events/playerEvents.js';
import {setupChatEvents} from './events/chatEvents.js';
import {setupDisconnectEvents} from './events/disconnectEvents.js';

const app = express();
app.use(cors());
app.use(express.json());

const httpServer = createServer(app);

const io = new Server(httpServer, {
    cors: {
        origin: config.CLIENT_URL, methods: ['GET', 'POST']
    }
});

// Initialize rate limiter
initRateLimiter();

// Socket.io connection handling
io.on('connection', (socket) => {
    console.log(`[Socket] User connected: ${socket.id}`);
    setupRoomEvents(io, socket);
    setupReadyEvents(io, socket);
    setupPlayerEvents(io, socket);
    setupChatEvents(io, socket);
    setupDisconnectEvents(socket);
});

// Start server
httpServer.listen(config.PORT, () => {
    console.log(`
  ╔═══════════════════════════════════════════╗
  ║                                           ║
  ║    DuoWatch Server Running!             ║
  ║                                           ║
  ║   Port: ${config.PORT}                          ║
  ║   URL:  http://localhost:${config.PORT}        ║
  ║                                           ║
  ╚═══════════════════════════════════════════╝
  `);
});
