import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { db } from '../stores/datastore.js';
import { useSocketContext } from '../context/SocketContext';

/**
 * VideoPlayer with VidFast integration
 *
 * VidFast supports PostMessage API for full player control:
 * - play, pause, seek, volume, mute
 * - Real-time events: play, pause, seeked, timeupdate
 *
 * This enables PERFECT SYNC between host and members!
 */

// Valid VidFast origins for message verification
const VIDFAST_ORIGINS = [
  'https://vidfast.pro',
  'https://vidfast.in',
  'https://vidfast.io',
  'https://vidfast.me',
  'https://vidfast.net',
  'https://vidfast.pm',
  'https://vidfast.xyz'
];

export default function VideoPlayer({
  tmdbId,
  mediaType = 'movie',
  season,
  episode,
  startAt = 0
}) {
  const iframeRef = useRef(null);
  const { hostPlay, hostPause, hostSeek, hostTimeSync, sendTimeUpdate } = useSocketContext();
  const {
    setMyTime,
    setMyState,
    setDuration,
    partnerOnline,
    isHost,
    syncCommand,
    clearSyncCommand
  } = db();

  // Track if we're currently syncing to avoid feedback loops
  const isSyncingRef = useRef(false);
  const lastSyncTimeRef = useRef(0);
  const myTimeRef = useRef(0);
  const hasInitialSyncedRef = useRef(false);

  // ==================== AD TIP STATE ====================
  const [showAdTip, setShowAdTip] = useState(() => {
    return !localStorage.getItem('duowatch_adtip_dismissed');
  });

  const dismissAdTip = () => {
    localStorage.setItem('duowatch_adtip_dismissed', 'true');
    setShowAdTip(false);
  };

  // ==================== VIDEO URL ====================
  const videoUrl = useMemo(() => {
    let url = `https://vidfast.pro/${mediaType}/${tmdbId}`;
    if (mediaType === 'tv' && season && episode) {
      url += `/${season}/${episode}`;
    }

    const params = new URLSearchParams({
      autoPlay: 'true',
      title: 'true',
      poster: 'true',
      theme: 'E91E63',
      fullscreenButton: 'true',
      chromecast: 'false'
    });

    if (startAt > 0) {
      params.set('startAt', Math.floor(startAt).toString());
    }

    if (mediaType === 'tv') {
      params.set('nextButton', 'true');
    }

    return `${url}?${params.toString()}`;
  }, [mediaType, tmdbId, season, episode, startAt]);

  // ==================== POSTMESSAGE CONTROLS ====================
  const sendPlayerCommand = useCallback((command, params = {}) => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { command, ...params },
        '*'
      );
      console.log('[VidFast] Sent command:', command, params);
    } else {
      console.warn('[VidFast] Cannot send command - iframe not ready');
    }
  }, []);

  const playerPlay = useCallback(() => {
    sendPlayerCommand('play');
  }, [sendPlayerCommand]);

  const playerPause = useCallback(() => {
    sendPlayerCommand('pause');
  }, [sendPlayerCommand]);

  const playerSeek = useCallback((time) => {
    const seekTime = Math.floor(time);
    console.log('[VidFast] Seeking to:', seekTime);
    sendPlayerCommand('seek', { time: seekTime });
  }, [sendPlayerCommand]);

  const playerGetStatus = useCallback(() => {
    sendPlayerCommand('getStatus');
  }, [sendPlayerCommand]);

  // ==================== VIDFAST EVENT LISTENER ====================
  useEffect(() => {
    const handleMessage = (event) => {
      // Verify origin is from VidFast
      if (!VIDFAST_ORIGINS.includes(event.origin)) return;
      if (!event.data) return;

      // Handle player events
      if (event.data.type === 'PLAYER_EVENT') {
        const {
          event: playerEvent,
          currentTime,
          duration
        } = event.data.data;

        // Update our state and ref
        setMyTime(currentTime);
        myTimeRef.current = currentTime;
        if (duration) setDuration(duration);

        // Don't broadcast events while we're syncing (to avoid loops)
        if (isSyncingRef.current) {
          return;
        }

        switch (playerEvent) {
          case 'play':
            console.log('[VidFast] Play event at:', currentTime);
            setMyState('playing');
            if (isHost && partnerOnline) {
              hostPlay(currentTime);
            }
            break;

          case 'pause':
            console.log('[VidFast] Pause event at:', currentTime);
            setMyState('paused');
            if (isHost && partnerOnline) {
              hostPause(currentTime);
            }
            break;

          case 'seeked':
            console.log('[VidFast] Seeked event to:', currentTime);
            if (isHost && partnerOnline) {
              hostSeek(currentTime);
            }
            break;

          case 'timeupdate':
            // Send time updates periodically (both host and member)
            if (partnerOnline) {
              const now = Date.now();
              if (now - lastSyncTimeRef.current > 1500) {
                if (isHost) {
                  // Host sends authoritative time sync
                  hostTimeSync(currentTime);
                } else {
                  // Member sends their time for display purposes
                  sendTimeUpdate(currentTime, duration);
                }
                lastSyncTimeRef.current = now;
              }
            }
            break;

          case 'playerstatus':
            console.log('[VidFast] Player status:', event.data.data);
            break;

          case 'ended':
            setMyState('ended');
            break;

          default:
            // Unknown event type
            break;
        }
      }

      // Handle media data for progress saving
      if (event.data.type === 'MEDIA_DATA') {
        localStorage.setItem('duowatch_vidfast_progress', JSON.stringify(event.data.data));
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [setMyTime, setMyState, setDuration, isHost, hostPlay, hostPause, hostSeek, hostTimeSync, partnerOnline]);

  // ==================== BACKUP TIME SYNC ====================
  // Poll periodically to ensure time is always being shared
  useEffect(() => {
    if (!partnerOnline) return;

    const interval = setInterval(() => {
      // Request status from player
      playerGetStatus();

      // Send current known time
      if (myTimeRef.current > 0) {
        if (isHost) {
          hostTimeSync(myTimeRef.current);
        } else {
          sendTimeUpdate(myTimeRef.current, 0);
        }
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [isHost, partnerOnline, hostTimeSync, sendTimeUpdate, playerGetStatus]);

  // ==================== SYNC COMMAND HANDLER ====================
  useEffect(() => {
    if (!syncCommand || isHost) return;

    console.log('[VidFast] ⚡ Received sync command:', syncCommand);
    const { action, time } = syncCommand;

    // Clear the command first to prevent re-triggering
    clearSyncCommand();

    // Set syncing flag to prevent feedback loops
    isSyncingRef.current = true;

    switch (action) {
      case 'play':
        console.log('[VidFast] Executing PLAY sync to time:', time);
        // Seek to host time first, then play
        playerSeek(time);
        setTimeout(() => {
          playerPlay();
          isSyncingRef.current = false;
        }, 300);
        return; // Early return since we handle flag in timeout

      case 'pause':
        console.log('[VidFast] Executing PAUSE sync');
        playerPause();
        break;

      case 'seek':
        console.log('[VidFast] Executing SEEK sync to time:', time);
        playerSeek(time);
        break;

      default:
        console.log('[VidFast] Unknown sync action:', action);
        break;
    }

    // Clear syncing flag after a short delay
    setTimeout(() => {
      isSyncingRef.current = false;
    }, 500);
  }, [syncCommand, isHost, clearSyncCommand, playerSeek, playerPlay, playerPause]);

  // ==================== INITIAL SYNC FOR MEMBERS ====================
  useEffect(() => {
    if (isHost || !partnerOnline || hasInitialSyncedRef.current) return;

    // When member first connects and partner is online, wait a bit then sync
    const timeout = setTimeout(() => {
      const currentPartnerTime = db.getState().partnerTime;
      if (currentPartnerTime > 0) {
        console.log('[VidFast] Initial sync to host time:', currentPartnerTime);
        isSyncingRef.current = true;
        playerSeek(currentPartnerTime);
        hasInitialSyncedRef.current = true;
        setTimeout(() => {
          isSyncingRef.current = false;
        }, 500);
      }
    }, 2000);

    return () => clearTimeout(timeout);
  }, [isHost, partnerOnline, playerSeek]);

  // ==================== AUTO DRIFT CORRECTION ====================
  useEffect(() => {
    if (isHost || !partnerOnline) return;

    const interval = setInterval(() => {
      if (isSyncingRef.current) return;

      const currentPartnerTime = db.getState().partnerTime;
      const currentMyTime = myTimeRef.current;
      const drift = Math.abs(currentMyTime - currentPartnerTime);

      // Only log if there's meaningful data
      if (currentPartnerTime > 0 || currentMyTime > 0) {
        console.log(`[VidFast] Drift: me=${currentMyTime.toFixed(1)}s, host=${currentPartnerTime.toFixed(1)}s, drift=${drift.toFixed(1)}s`);
      }

      // Auto-correct if drift > 3 seconds
      if (drift > 3 && currentPartnerTime > 0) {
        console.log(`[VidFast] 🔄 Auto-correcting drift: ${drift.toFixed(1)}s`);
        isSyncingRef.current = true;
        playerSeek(currentPartnerTime);
        setTimeout(() => {
          isSyncingRef.current = false;
        }, 500);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [isHost, partnerOnline, playerSeek]);

  // ==================== ANTI-AD SHIELD ====================
  useEffect(() => {
    const originalOpen = window.open;
    window.open = function(url) {
      console.log('[AdShield] Blocked popup:', url);
      return null;
    };
    return () => {
      window.open = originalOpen;
    };
  }, []);

  // ==================== RENDER ====================
  return (
    <div className="relative" data-duowatch="player">
      {/* 16:9 aspect ratio container */}
      <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
        <iframe
          ref={iframeRef}
          src={videoUrl}
          className="absolute inset-0 w-full h-full"
          style={{ border: 'none' }}
          allow="encrypted-media; autoplay; fullscreen"
          allowFullScreen
          data-duowatch="iframe"
        />

        {/* Sync indicator for members */}
        {!isHost && partnerOnline && (
          <div className="absolute bottom-2 right-2 z-10">
            <div className="px-2 py-1 rounded text-xs font-medium bg-green-500/80 text-white flex items-center gap-1">
              <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
              Synced with host
            </div>
          </div>
        )}
      </div>

      {/* Ad blocker recommendation */}
      {showAdTip && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/95 text-white p-6 rounded-xl text-center max-w-sm z-30 border border-pink-500/30">
          <span className="text-4xl mb-3 block">🛡️</span>
          <p className="font-bold text-lg mb-2">Ad Blocker Recommended</p>
          <p className="text-gray-300 text-sm mb-4">
            Install <span className="text-pink-400 font-medium">uBlock Origin</span> for the best experience.
          </p>
          <div className="flex gap-2 justify-center">
            <a
              href="https://chromewebstore.google.com/detail/ublock-origin/cjpalhdlnbpafiamejdnhcphjbkeiagm"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-pink-500 hover:bg-pink-600 rounded-lg text-sm font-medium transition-colors"
              data-duowatch="link"
            >
              Get uBlock Origin
            </a>
            <button
              onClick={dismissAdTip}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm transition-colors"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* Waiting for partner banner */}
      {!partnerOnline && (
        <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/80 to-transparent p-4 z-10">
          <div className="flex items-center justify-center gap-3 text-sm">
            <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
            <span className="text-white">Waiting for partner to join...</span>
          </div>
        </div>
      )}

      {/* Host indicator */}
      {isHost && (
        <div className="absolute top-2 left-2 z-10">
          <div className="px-2 py-1 rounded text-xs font-medium bg-pink-500/80 text-white">
             You are the host
          </div>
        </div>
      )}
    </div>
  );
}
