import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { db } from '../stores/datastore.js';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

export function useSocket() {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [latency, setLatency] = useState(0);

  const {
    setPartnerOnline,
    setPartnerReady,
    setPartnerTime,
    setPartnerState,
    addMessage,
    showNotification,
    setCountdown,
    setSyncState
  } = db();

  // Initialize socket connection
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
      console.error('[Socket] Connection error:', error);
      setIsConnected(false);
    });

    // Partner events
    socket.on('partner_joined', (data) => {
      console.log('[Socket] Partner joined:', data);
      setPartnerOnline(true);
      showNotification({
        type: 'info',
        message: '🎉 Your partner joined!',
        action: 'Click Ready when you\'re set'
      });
    });

    socket.on('partner_left', () => {
      console.log('[Socket] Partner left');
      setPartnerOnline(false);
      setPartnerReady(false);
      showNotification({
        type: 'warning',
        message: 'Partner left the room'
      });
    });

    socket.on('partner_disconnected', () => {
      console.log('[Socket] Partner disconnected');
      setPartnerOnline(false);
      setPartnerReady(false);
      showNotification({
        type: 'warning',
        message: 'Partner disconnected',
        action: 'Waiting for them to reconnect...'
      });
    });

    // Ready events
    socket.on('partner_ready', (data) => {
      console.log('[Socket] Partner ready:', data);
      setPartnerReady(true);
      if (!data.allReady) {
        showNotification({
          type: 'info',
          message: '✓ Partner is ready!',
          action: 'Click Ready to start'
        });
      }
    });

    socket.on('partner_unready', () => {
      console.log('[Socket] Partner unready');
      setPartnerReady(false);
    });

    socket.on('start_countdown', (data) => {
      console.log('[Socket] Start countdown:', data);
      setCountdown(data.countdown);
      setSyncState('countdown');
    });

    // Player events from partner
    socket.on('partner_player_event', (data) => {
      const { event, currentTime } = data;
      setPartnerTime(currentTime);

      if (event === 'play') {
        setPartnerState('playing');
        showNotification({
          type: 'action',
          message: '▶️ Partner started playing',
          action: 'Click play to sync'
        });
      } else if (event === 'pause') {
        setPartnerState('paused');
        showNotification({
          type: 'action',
          message: '⏸️ Partner paused',
          action: 'Pause to stay in sync'
        });
      } else if (event === 'seeked') {
        showNotification({
          type: 'action',
          message: `⏩ Partner seeked to ${formatTime(currentTime)}`,
          action: `Seek to ${formatTime(currentTime)}`
        });
      }
    });

    socket.on('partner_time_update', (data) => {
      setPartnerTime(data.currentTime);
    });

    // Chat events
    socket.on('chat_message', (data) => {
      const isMe = data.senderId === socket.id;
      addMessage({
        text: data.message,
        isMe,
        timestamp: data.timestamp
      });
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

    return () => {
      clearInterval(pingInterval);
      socket.disconnect();
    };
  }, []);

  // Socket methods
  const createRoom = useCallback((mediaInfo) => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current) {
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
      if (!socketRef.current) {
        reject(new Error('Socket not connected'));
        return;
      }

      socketRef.current.emit('join_room', { roomId }, (response) => {
        if (response.error) {
          reject(new Error(response.error));
        } else {
          if (response.partnerOnline) {
            setPartnerOnline(true);
          }
          resolve(response);
        }
      });
    });
  }, [setPartnerOnline]);

  const leaveRoom = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.emit('leave_room');
    }
  }, []);

  const setReady = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current) {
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
    if (socketRef.current) {
      socketRef.current.emit('player_event', { event, currentTime, duration });
    }
  }, []);

  const sendTimeUpdate = useCallback((currentTime, duration) => {
    if (socketRef.current) {
      socketRef.current.emit('time_update', { currentTime, duration });
    }
  }, []);

  const sendChatMessage = useCallback((message) => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current) {
        reject(new Error('Socket not connected'));
        return;
      }

      socketRef.current.emit('chat_message', { message }, (response) => {
        if (response?.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      });
    });
  }, []);

  return {
    socket: socketRef.current,
    isConnected,
    latency,
    createRoom,
    joinRoom,
    leaveRoom,
    setReady,
    sendPlayerEvent,
    sendTimeUpdate,
    sendChatMessage
  };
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

