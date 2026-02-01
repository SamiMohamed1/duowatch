export default function Loading({ text = 'Loading...', size = 'md' }) {
  const sizes = {
    sm: 'w-6 h-6 border-2',
    md: 'w-10 h-10 border-3',
    lg: 'w-16 h-16 border-4',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        className={`${sizes[size]} border-pink-500 border-t-transparent rounded-full animate-spin`}
      />
      {text && <p className="text-gray-400 text-sm">{text}</p>}
    </div>
  );
}

export function LoadingOverlay({ text = 'Loading...' }) {
  return (
    <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-30">
      <div className="bg-[#1a1a1a] rounded-xl p-6 shadow-xl">
        <Loading text={text} size="lg" />
      </div>
    </div>
  );
}

export function LoadingPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0f0f0f]">
      <div className="text-center">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent mb-6">
          DuoWatch
        </h1>
        <Loading text="Loading..." size="lg" />
      </div>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-[#1a1a1a] rounded-xl p-4 animate-pulse">
      <div className="flex gap-4">
        <div className="w-16 h-24 bg-gray-700 rounded-lg" />
        <div className="flex-1 space-y-3">
          <div className="h-5 bg-gray-700 rounded w-3/4" />
          <div className="h-4 bg-gray-700 rounded w-1/2" />
          <div className="h-3 bg-gray-700 rounded w-1/4" />
        </div>
      </div>
    </div>
  );
}

