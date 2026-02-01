import { useState } from 'react';

export default function RoomHeader({ roomId, onLeave }) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join my DuoWatch room!',
          text: `Join me to watch together! Room code: ${roomId}`,
          url: shareUrl
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          handleCopyCode();
        }
      }
    } else {
      handleCopyCode();
    }
  };

  return (
    <header className="bg-[#1a1a1a] border-b border-gray-800 px-3 py-2 md:px-4 md:py-3">
      <div className="flex items-center justify-between gap-2">
        {/* Logo - hidden on small screens */}
        <button
          onClick={onLeave}
          className="hidden sm:block text-xl md:text-2xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent
                   hover:opacity-80 transition-opacity cursor-pointer"
          title="Leave room and go home"
        >
          DuoWatch
        </button>

        {/* Room code */}
        <div className="flex items-center gap-1 sm:gap-2 bg-[#252525] px-2 sm:px-4 py-1.5 sm:py-2 rounded-lg">
          <span className="hidden sm:inline text-gray-400 text-sm">Room:</span>
          <span className="font-mono font-bold text-base sm:text-lg tracking-wider">{roomId}</span>
          <button
            onClick={handleCopyCode}
            className="p-1 hover:bg-gray-700 rounded transition-colors"
            title="Copy room code"
          >
            {copied ? (
              <svg className="w-4 h-4 sm:w-5 sm:h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            )}
          </button>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={handleShare}
            className="px-2 sm:px-4 py-1.5 sm:py-2 bg-pink-500 rounded-lg font-medium text-white
                     hover:bg-pink-600 transition-colors flex items-center gap-1 sm:gap-2 text-sm sm:text-base"
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
            <span className="hidden sm:inline">Share</span>
          </button>

          <button
            onClick={onLeave}
            className="px-2 sm:px-4 py-1.5 sm:py-2 bg-gray-700 rounded-lg text-gray-300
                     hover:bg-red-500 hover:text-white transition-colors text-sm sm:text-base"
          >
            <span className="hidden sm:inline">Leave</span>
            <svg className="w-4 h-4 sm:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
