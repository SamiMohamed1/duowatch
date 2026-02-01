import { db } from '../stores/datastore.js';
import { useSocketContext } from '../context/SocketContext';

export default function PartnerStatus() {
  const { partnerOnline } = db();
  const { latency, isConnected } = useSocketContext();

  // Determine connection quality based on latency
  const getConnectionQuality = () => {
    if (!isConnected) return { text: 'Disconnected', color: 'red', bars: 0 };
    if (latency < 50) return { text: 'Excellent', color: 'green', bars: 4 };
    if (latency < 100) return { text: 'Good', color: 'green', bars: 3 };
    if (latency < 200) return { text: 'Fair', color: 'yellow', bars: 2 };
    return { text: 'Poor', color: 'red', bars: 1 };
  };

  const quality = getConnectionQuality();

  return (
    <div className="bg-[#1a1a1a] rounded-xl p-4">
      <h3 className="font-medium text-gray-300 mb-3">Partner Status</h3>

      <div className="flex items-center gap-3">
        {/* Online indicator */}
        <div className={`w-3 h-3 rounded-full ${
          partnerOnline ? 'bg-green-500' : 'bg-gray-500'
        }`} />

        {/* Status text */}
        <div className="flex-1">
          <p className="font-medium text-white">
            {partnerOnline ? 'Partner connected' : 'Waiting for partner...'}
          </p>
          {!partnerOnline && (
            <p className="text-sm text-gray-400">Share the room code to invite them</p>
          )}
        </div>
      </div>

      {/* Connection quality */}
      {partnerOnline && (
        <div className="mt-4 pt-4 border-t border-gray-800">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Connection</span>
            <div className="flex items-center gap-2">
              <div className="flex gap-0.5">
                {[1, 2, 3, 4].map((bar) => (
                  <div
                    key={bar}
                    className={`w-1 rounded-sm ${
                      bar <= quality.bars 
                        ? `bg-${quality.color}-500` 
                        : 'bg-gray-600'
                    }`}
                    style={{ height: `${bar * 4 + 4}px` }}
                  />
                ))}
              </div>
              <span className={`text-${quality.color}-400`}>{quality.text}</span>
            </div>
          </div>
          <div className="flex items-center justify-between text-sm mt-2">
            <span className="text-gray-400">Latency</span>
            <span className={`text-${quality.color}-400`}>{latency}ms</span>
          </div>
        </div>
      )}
    </div>
  );
}
