import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { db } from '../stores/datastore.js';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [latency, setLatency] = useState(0);

  useEffect(() => {
    const socket = io(SERVER_URL, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 30000,
      reconnectionAttempts: Infinity,
      transports: ['websocket', 'polling']
    });

    socketRef.current = socket;

    // Connection events
    socket.on('connect', () => {
      console.log('[Socket] Connected:', socket.id);
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('[Socket] Disconnected');
      setIsConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('[Socket] Connection error:', error.message);
      setIsConnected(false);
    });

    // Partner events
    socket.on('partner_joined', () => {
      const store = db.getState();
      store.setPartnerOnline(true);
      store.showNotification({
        type: 'info',
        message: '🎉 Your partner joined!',
        action: 'Click Ready when you\'re set'
      });
    });

    socket.on('partner_left', () => {
      const store = db.getState();
      store.setPartnerOnline(false);
      store.setPartnerReady(false);
      store.showNotification({
        type: 'warning',
        message: 'Partner left the room'
      });
    });

    socket.on('partner_disconnected', () => {
      const store = db.getState();
      store.setPartnerOnline(false);
      store.setPartnerReady(false);
      store.showNotification({
        type: 'warning',
        message: 'Partner disconnected',
        action: 'Waiting for them to reconnect...'
      });
    });

    // Ready events
    socket.on('partner_ready', (data) => {
      const store = db.getState();
      store.setPartnerReady(true);
      if (!data.allReady) {
        store.showNotification({
          type: 'info',
          message: '✓ Partner is ready!',
          action: 'Click Ready to start'
        });
      }
    });

    socket.on('partner_unready', () => {
      db.getState().setPartnerReady(false);
    });

    socket.on('start_countdown', (data) => {
      const store = db.getState();
      store.setCountdown(data.countdown);
      store.setSyncState('countdown');
    });

    // Player events from partner
    socket.on('partner_player_event', (data) => {
      const store = db.getState();
      const { event, currentTime } = data;
      store.setPartnerTime(currentTime);

      if (event === 'play') {
        store.setPartnerState('playing');
        store.showNotification({
          type: 'action',
          message: '▶️ Partner started playing',
          action: 'Click play to sync'
        });
      } else if (event === 'pause') {
        store.setPartnerState('paused');
        store.showNotification({
          type: 'action',
          message: '⏸️ Partner paused',
          action: 'Pause to stay in sync'
        });
      } else if (event === 'seeked') {
        store.showNotification({
          type: 'action',
          message: `⏩ Partner seeked to ${formatTime(currentTime)}`,
          action: `Seek to ${formatTime(currentTime)}`
        });
      }
    });

    socket.on('partner_time_update', (data) => {
      db.getState().setPartnerTime(data.currentTime);
    });

    // ==================== HOST SYNC EVENTS ====================
    // These events are sent FROM host TO members
    // When host plays/pauses/seeks, members receive these and sync

    socket.on('host_play', (data) => {
      console.log('[Socket] Received host_play:', data);
      const store = db.getState();
      // Only react if we're NOT the host
      if (!store.isHost) {
        store.setPartnerTime(data.currentTime);
        store.setPartnerState('playing');
        store.setSyncCommand({ action: 'play', time: data.currentTime });
      }
    });

    socket.on('host_pause', (data) => {
      console.log('[Socket] Received host_pause:', data);
      const store = db.getState();
      if (!store.isHost) {
        store.setPartnerTime(data.currentTime);
        store.setPartnerState('paused');
        store.setSyncCommand({ action: 'pause', time: data.currentTime });
      }
    });

    socket.on('host_seek', (data) => {
      console.log('[Socket] Received host_seek:', data);
      const store = db.getState();
      if (!store.isHost) {
        store.setPartnerTime(data.currentTime);
        store.setSyncCommand({ action: 'seek', time: data.currentTime });
      }
    });

    socket.on('host_time_sync', (data) => {
      const store = db.getState();
      if (!store.isHost) {
        store.setPartnerTime(data.currentTime);
        // Auto-correct if drift is too large (handled in VideoPlayer)
      }
    });

    // Chat events
    socket.on('chat_message', (data) => {
      const isMe = data.senderId === socket.id;
      if (!isMe) {
        db.getState().addMessage({
          text: data.message,
          isMe: false,
          timestamp: data.timestamp
        });
      }
    });

    // Ping interval for latency measurement
    const pingInterval = setInterval(() => {
      const start = Date.now();
      socket.emit('ping', { clientTime: start }, (response) => {
        if (response) {
          setLatency(Date.now() - start);
        }
      });
    }, 5000);

    // Disconnect socket on tab/window close so the server removes the user from their room
    const handleBeforeUnload = () => {
      socket.disconnect();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearInterval(pingInterval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      socket.disconnect();
    };
  }, []);

  // Socket methods
  const createRoom = useCallback((mediaInfo) => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current?.connected) {
        reject(new Error('Socket not connected'));
        return;
      }

      socketRef.current.emit('create_room', mediaInfo, (response) => {
        if (response.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      });
    });
  }, []);

  const joinRoom = useCallback((roomId) => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current?.connected) {
        reject(new Error('Socket not connected'));
        return;
      }

      socketRef.current.emit('join_room', { roomId }, (response) => {
        if (response.error) {
          reject(new Error(response.error));
        } else {
          if (response.partnerOnline) {
            db.getState().setPartnerOnline(true);
          }
          resolve(response);
        }
      });
    });
  }, []);

  const leaveRoom = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.emit('leave_room');
    }
  }, []);

  const setReady = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current?.connected) {
        reject(new Error('Socket not connected'));
        return;
      }

      socketRef.current.emit('ready', {}, (response) => {
        if (response?.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      });
    });
  }, []);

  const sendPlayerEvent = useCallback((event, currentTime, duration) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('player_event', { event, currentTime, duration });
    }
  }, []);

  const sendTimeUpdate = useCallback((currentTime, duration) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('time_update', { currentTime, duration });
    }
  }, []);

  const sendChatMessage = useCallback((message) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('chat_message', { message });
    }
  }, []);

  // HOST SYNC CONTROLS - only host should call these
  const hostPlay = useCallback((currentTime) => {
    if (socketRef.current?.connected) {
      console.log('[Socket] Emitting host_play:', currentTime);
      socketRef.current.emit('host_play', { currentTime });
    }
  }, []);

  const hostPause = useCallback((currentTime) => {
    if (socketRef.current?.connected) {
      console.log('[Socket] Emitting host_pause:', currentTime);
      socketRef.current.emit('host_pause', { currentTime });
    }
  }, []);

  const hostSeek = useCallback((currentTime) => {
    if (socketRef.current?.connected) {
      console.log('[Socket] Emitting host_seek:', currentTime);
      socketRef.current.emit('host_seek', { currentTime });
    }
  }, []);

  const hostTimeSync = useCallback((currentTime) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('host_time_sync', { currentTime });
    }
  }, []);

  // Expose socket ref for WebRTC service
  const getSocketRef = useCallback(() => socketRef.current, []);

  const value = {
    socket: socketRef.current,
    isConnected,
    latency,
    createRoom,
    joinRoom,
    leaveRoom,
    setReady,
    sendPlayerEvent,
    sendTimeUpdate,
    sendChatMessage,
    hostPlay,
    hostPause,
    hostSeek,
    hostTimeSync,
    getSocketRef
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocketContext() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocketContext must be used within a SocketProvider');
  }
  return context;
}

// Helper function
function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return h > 0
    ? `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    : `${m}:${s.toString().padStart(2, '0')}`;
}
