import { db } from '../stores/datastore.js';

export default function Notification({ notification }) {
  const { clearNotification } = db();

  if (!notification) return null;

  const bgColors = {
    action: 'bg-pink-500/90',
    info: 'bg-blue-500/90',
    warning: 'bg-yellow-500/90',
    error: 'bg-red-500/90'
  };

  return (
    <div
      className={`absolute top-4 left-1/2 transform -translate-x-1/2 
                  ${bgColors[notification.type] || bgColors.info}
                  text-white px-6 py-3 rounded-xl shadow-lg
                  animate-fade-in-down z-10`}
    >
      <div className="flex items-center gap-3">
        <div>
          <p className="font-bold">{notification.message}</p>
          {notification.action && (
            <p className="text-sm opacity-90">{notification.action}</p>
          )}
        </div>
        <button
          onClick={clearNotification}
          className="ml-2 p-1 hover:bg-white/20 rounded-full transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

