import { db } from '../stores/datastore.js';

function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return h > 0
    ? `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    : `${m}:${s.toString().padStart(2, '0')}`;
}

export default function SyncStatus() {
  const {
    myTime,
    myState,
    partnerTime,
    partnerState,
    partnerOnline,
    isHost
  } = db();

  const drift = Math.abs(myTime - partnerTime);
  const syncStatus = drift < 5 ? 'synced' : 'out-of-sync';

  return (
    <div className="bg-[#1a1a1a] rounded-xl p-3 md:p-4">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 md:gap-4">
        {/* Left side - Sync status */}
        <div className="flex items-center gap-2 md:gap-4">
          {partnerOnline ? (
            <div className="flex items-center gap-2">
              {syncStatus === 'synced' && (
                <>
                  <div className="relative">
                    <div className="w-3 h-3 bg-green-500 rounded-full" />
                    <div className="absolute inset-0 w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                  </div>
                  <span className="text-green-400 font-medium text-sm md:text-base">Sync</span>
                </>
              )}
              {syncStatus === 'out-of-sync' && (
                <>
                  <div className="w-3 h-3 bg-red-500 rounded-full" />
                  <span className="text-red-400 font-medium text-sm md:text-base">
                    Out of sync by {drift.toFixed(0)}s
                  </span>
                </>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-gray-500 rounded-full" />
              <span className="text-gray-400 text-sm md:text-base">Waiting for partner</span>
            </div>
          )}
        </div>

        {/* Center - Time display */}
        <div className="flex items-center gap-4 md:gap-6 text-sm">
          <div className="text-center">
            <p className="text-gray-500 text-xs">{isHost ? 'You (Host)' : 'You'}</p>
            <p className="font-mono text-base md:text-lg">{formatTime(myTime)}</p>
            <p className="text-xs text-gray-500">
              {myState === 'playing' ? '▶️' : '⏸️'}
              <span className="hidden md:inline"> {myState === 'playing' ? 'Playing' : 'Paused'}</span>
            </p>
          </div>
          <div className="text-gray-600">|</div>
          <div className="text-center">
            <p className="text-gray-500 text-xs">{isHost ? 'Partner' : 'Host'}</p>
            <p className="font-mono text-base md:text-lg">{partnerOnline ? formatTime(partnerTime) : '--:--'}</p>
            <p className="text-xs text-gray-500">
              {!partnerOnline ? '⚫' : partnerState === 'playing' ? '▶️' : '⏸️'}
              <span className="hidden md:inline"> {!partnerOnline ? 'Offline' : partnerState === 'playing' ? 'Playing' : 'Paused'}</span>
            </p>
          </div>
        </div>

        {/* Right side - Role indicator */}
        <div className="flex items-center gap-2">
          {isHost ? (
            <div className="px-3 py-1.5 bg-pink-500/20 border border-pink-500/30 rounded-lg text-pink-400 text-sm">
               Host controls playback
            </div>
          ) : (
            <div className="px-3 py-1.5 bg-purple-500/20 border border-purple-500/30 rounded-lg text-purple-400 text-sm">
               Following host
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
