import { useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db } from '../stores/datastore.js';
import { useSocketContext } from '../context/SocketContext';
import VideoPlayer from '../components/VideoPlayer';
import Chat from '../components/Chat';
import SyncStatus from '../components/SyncStatus';
import RoomHeader from '../components/RoomHeader';
import PartnerStatus from '../components/PartnerStatus';
import Notification from '../components/Notification';

export default function Room() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { leaveRoom: socketLeaveRoom, joinRoom, isConnected } = useSocketContext();
  const {
    roomId: storeRoomId,
    setRoom,
    tmdbId,
    mediaType,
    season,
    episode,
    notification
  } = db();

  // Track if component is properly mounted (prevents cleanup during React StrictMode test unmount)
  const isMountedRef = useRef(false);

  // Mark as mounted after a brief delay to ensure component is stable
  useEffect(() => {
    const timer = setTimeout(() => {
      isMountedRef.current = true;
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  // Ensure the user is removed from the room when the component unmounts
  // (e.g. browser back button, navigating away without clicking Leave)
  useEffect(() => {
    return () => {
      // Only cleanup if component was properly mounted (not just React StrictMode test)
      if (isMountedRef.current) {
        socketLeaveRoom();
        db.getState().leaveRoom();
      }
    };
  }, [socketLeaveRoom]);

  // If we navigate directly to room (via URL), join via socket
  useEffect(() => {
    if (!storeRoomId && roomId && isConnected) {
      // Try to join the room
      joinRoom(roomId)
        .then((response) => {
          setRoom(roomId, false);
          if (response.mediaInfo) {
            db.getState().setMedia(
              response.mediaInfo.mediaType,
              response.mediaInfo.tmdbId,
              response.mediaInfo.season,
              response.mediaInfo.episode
            );
          }
        })
        .catch((err) => {
          console.error('Failed to join room:', err);
          navigate('/');
        });
    }
  }, [roomId, storeRoomId, isConnected, joinRoom, setRoom, navigate]);

  const handleLeaveRoom = () => {
    // The unmount cleanup effect will call socketLeaveRoom() and store.leaveRoom()
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0f0f0f]">
      {/* Header */}
      <RoomHeader roomId={roomId} onLeave={handleLeaveRoom} />

      {/* Main content */}
      <div className="flex-1 flex flex-col lg:flex-row gap-3 p-3 md:gap-4 md:p-4">
        {/* Left side - Video */}
        <div className="flex-1 flex flex-col gap-4">
          {/* Video Player */}
          <div className="relative rounded-xl overflow-hidden bg-black">
            <VideoPlayer
              tmdbId={tmdbId || '786892'}
              mediaType={mediaType || 'movie'}
              season={season}
              episode={episode}
            />

            {/* Notification overlay */}
            {notification && <Notification notification={notification} />}
          </div>

          {/* Sync Status Bar */}
          <SyncStatus />
        </div>

        {/* Right side - Partner & Chat */}
        <div className="w-full lg:w-80 flex flex-col gap-4">
          {/* Partner Status */}
          <PartnerStatus />

          {/* Chat */}
          <div className="flex-1 min-h-64 md:min-h-80">
            <Chat />
          </div>
        </div>
      </div>
    </div>
  );
}

