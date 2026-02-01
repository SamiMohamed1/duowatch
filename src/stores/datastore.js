import { create } from 'zustand';

export const db = create((set, get) => ({
  // Room state
  roomId: null,
  isHost: false,

  // My state
  myTime: 0,
  myState: 'paused', // 'playing' | 'paused'
  isReady: false,

  // Partner state
  partnerTime: 0,
  partnerState: 'paused',
  partnerOnline: false,
  partnerReady: false,

  // Video info
  duration: 0,
  mediaType: 'movie',
  tmdbId: null,

  // Sync
  countdown: null,
  syncState: 'waiting', // 'waiting' | 'ready' | 'countdown' | 'playing' | 'paused' | 'resync'
  syncCommand: null, // { action: 'play' | 'pause' | 'seek', time: number }

  // Notifications
  notification: null,

  // Chat
  messages: [],

  // Actions - Room
  setRoom: (roomId, isHost = false) => set({ roomId, isHost }),
  leaveRoom: () => set({
    roomId: null,
    isHost: false,
    partnerOnline: false,
    partnerReady: false,
    isReady: false,
    syncState: 'waiting',
    syncCommand: null,
    messages: []
  }),

  // Actions - My state
  setMyTime: (time) => set({ myTime: time }),
  setMyState: (state) => set({ myState: state }),
  setReady: (ready) => set({ isReady: ready }),

  // Actions - Partner state
  setPartnerTime: (time) => set({ partnerTime: time }),
  setPartnerState: (state) => set({ partnerState: state }),
  setPartnerOnline: (online) => set({ partnerOnline: online }),
  setPartnerReady: (ready) => set({ partnerReady: ready }),

  // Actions - Video info
  setDuration: (duration) => set({ duration }),
  setMedia: (mediaType, tmdbId, season = null, episode = null) =>
    set({ mediaType, tmdbId, season, episode }),

  // Actions - Sync
  setCountdown: (countdown) => set({ countdown }),
  setSyncState: (syncState) => set({ syncState }),
  setSyncCommand: (syncCommand) => set({ syncCommand }),
  clearSyncCommand: () => set({ syncCommand: null }),

  // Actions - Notifications
  showNotification: (notification) => {
    set({ notification });
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
      if (get().notification === notification) {
        set({ notification: null });
      }
    }, 5000);
  },
  clearNotification: () => set({ notification: null }),

  addMessage: (message) => set(state => ({
    messages: [...state.messages, { ...message, id: Date.now() }]
  })),

}));
