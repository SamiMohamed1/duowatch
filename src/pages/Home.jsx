import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../stores/datastore.js';
import { useSocketContext } from '../context/SocketContext';

// TMDB API configuration
const TMDB_API_KEY = import.meta.env.VITE_TMDB_API_KEY || '';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

export default function Home() {
  const navigate = useNavigate();
  const { setRoom, setMedia } = db();
  const { createRoom, joinRoom, isConnected } = useSocketContext();

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchType, setSearchType] = useState('movie'); // 'movie' | 'tv'

  // Join room state
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');

  // TV Show episode selection
  const [selectedShow, setSelectedShow] = useState(null);
  const [showEpisodeModal, setShowEpisodeModal] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [selectedEpisode, setSelectedEpisode] = useState(1);

  // General state
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [popularContent, setPopularContent] = useState([]);

  // Fallback data
  const fallbackMovies = [
    { id: 786892, title: 'Furiosa: A Mad Max Saga', poster_path: '/iADOJ8Zymht2JPMoy3R7xceZprc.jpg', release_date: '2024', vote_average: 7.6 },
    { id: 1184918, title: 'The Wild Robot', poster_path: '/wTnV3PCVW5O92JMrFvvrRcV39RU.jpg', release_date: '2024', vote_average: 8.4 },
    { id: 533535, title: 'Deadpool & Wolverine', poster_path: '/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg', release_date: '2024', vote_average: 7.7 },
    { id: 762441, title: 'A Quiet Place: Day One', poster_path: '/hU42CRk14JuPEdqZG3AWmagiPAP.jpg', release_date: '2024', vote_average: 6.8 },
    { id: 573435, title: 'Bad Boys: Ride or Die', poster_path: '/nP6RliHjxsz4irTKsxe8FRhKZYl.jpg', release_date: '2024', vote_average: 7.5 },
    { id: 823464, title: 'Godzilla x Kong', poster_path: '/z1p34vh7dEOnLDmyCrlUVLuoDzd.jpg', release_date: '2024', vote_average: 7.1 },
  ];

  const fallbackTVShows = [
    { id: 1396, name: 'Breaking Bad', poster_path: '/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg', first_air_date: '2008', vote_average: 8.9 },
    { id: 94997, name: 'House of the Dragon', poster_path: '/1X4h40fcB4WWUmIBK0auT4zRBAV.jpg', first_air_date: '2022', vote_average: 8.4 },
    { id: 84773, name: 'The Lord of the Rings: The Rings of Power', poster_path: '/mYLOqiStMxDK3fYZFirgrMt8z5d.jpg', first_air_date: '2022', vote_average: 7.3 },
    { id: 76479, name: 'The Boys', poster_path: '/2zmTngn1tYC1AvfnrFLhxeD82hz.jpg', first_air_date: '2019', vote_average: 8.5 },
    { id: 1399, name: 'Game of Thrones', poster_path: '/1XS1oqL89opfnbLl8WnZY1O1uJx.jpg', first_air_date: '2011', vote_average: 8.4 },
    { id: 63174, name: 'Lucifer', poster_path: '/ekZobS8isE6mA53RAiGDG93hBxL.jpg', first_air_date: '2016', vote_average: 8.5 },
  ];

  // Fetch popular content when searchType changes
  useEffect(() => {
    fetchPopularContent();
  }, [searchType]);

  const fetchPopularContent = async () => {
    if (!TMDB_API_KEY) {
      // Use fallback content if no API key
      setPopularContent(searchType === 'movie' ? fallbackMovies : fallbackTVShows);
      return;
    }

    try {
      const endpoint = searchType === 'movie' ? 'movie/popular' : 'tv/popular';
      const response = await fetch(
        `${TMDB_BASE_URL}/${endpoint}?api_key=${TMDB_API_KEY}&language=en-US&page=1`
      );
      const data = await response.json();
      setPopularContent(data.results?.slice(0, 12) || []);
    } catch (err) {
      console.error('Failed to fetch popular content:', err);
      setPopularContent(searchType === 'movie' ? fallbackMovies : fallbackTVShows);
    }
  };

  // Debounced search
  const searchContent = useCallback(async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);

    // If no API key, use mock search
    if (!TMDB_API_KEY) {
      await new Promise(resolve => setTimeout(resolve, 300));
      const fallback = searchType === 'movie' ? fallbackMovies : fallbackTVShows;
      const mockResults = fallback.filter(m =>
        (m.title || m.name)?.toLowerCase().includes(query.toLowerCase())
      );
      setSearchResults(mockResults);
      setIsSearching(false);
      return;
    }

    try {
      const endpoint = searchType === 'movie' ? 'search/movie' : 'search/tv';
      const response = await fetch(
        `${TMDB_BASE_URL}/${endpoint}?api_key=${TMDB_API_KEY}&language=en-US&query=${encodeURIComponent(query)}&page=1`
      );
      const data = await response.json();
      setSearchResults(data.results?.slice(0, 12) || []);
    } catch (err) {
      console.error('Search failed:', err);
      setError('Search failed. Please try again.');
    } finally {
      setIsSearching(false);
    }
  }, [searchType]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      searchContent(searchQuery);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery, searchContent]);

  // Handle content selection
  const handleSelectContent = async (item) => {
    if (searchType === 'tv') {
      // For TV shows, open episode selection modal
      setSelectedShow(item);
      setSelectedSeason(1);
      setSelectedEpisode(1);
      setShowEpisodeModal(true);
    } else {
      // For movies, create room directly
      await createRoomWithMedia(item, 'movie');
    }
  };

  // Create room with media
  const createRoomWithMedia = async (item, type, season = null, episode = null) => {
    setLoading(true);
    setError('');

    try {
      const mediaInfo = {
        mediaType: type,
        tmdbId: String(item.id),
        title: item.title || item.name,
        poster: item.poster_path,
        season: season ? String(season) : null,
        episode: episode ? String(episode) : null
      };

      const response = await createRoom(mediaInfo);

      setRoom(response.roomId, true);
      setMedia(type, String(item.id), season ? String(season) : null, episode ? String(episode) : null);
      navigate(`/room/${response.roomId}`);
    } catch (err) {
      setError(err.message || 'Failed to create room');
      setLoading(false);
    }
  };

  // Start watching TV show
  const handleStartTVShow = async () => {
    if (!selectedShow) return;
    setShowEpisodeModal(false);
    await createRoomWithMedia(selectedShow, 'tv', selectedSeason, selectedEpisode);
  };

  // Join existing room
  const handleJoinRoom = async () => {
    if (!joinCode.trim()) {
      setError('Please enter a room code');
      return;
    }

    const code = joinCode.trim().toUpperCase();
    if (code.length !== 6) {
      setError('Room code must be 6 characters');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await joinRoom(code);

      setRoom(code, false);
      if (response.mediaInfo) {
        setMedia(
          response.mediaInfo.mediaType,
          response.mediaInfo.tmdbId,
          response.mediaInfo.season,
          response.mediaInfo.episode
        );
      }
      navigate(`/room/${code}`);
    } catch (err) {
      setError(err.message || 'Failed to join room');
      setLoading(false);
    }
  };

  // Get poster URL
  const getPosterUrl = (path, size = 'w342') => {
    if (!path) return null;
    return `${TMDB_IMAGE_BASE}/${size}${path}`;
  };

  // Display results (search results or popular content)
  const displayContent = searchQuery.trim() ? searchResults : popularContent;

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Connection status */}
      <div className="fixed top-4 right-4 z-50">
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs backdrop-blur-sm ${
          isConnected ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
        }`}>
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
          {isConnected ? 'Connected' : 'Connecting...'}
        </div>
      </div>

      {/* Header */}
      <header className="pt-8 pb-6 px-4 text-center">
        <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent mb-2">
          DuoWatch
        </h1>
      </header>

      {/* Main content */}
      <main className="max-w-6xl mx-auto px-4 pb-12">
        {/* Search Section */}
        <div className="mb-8">
          {/* Search type toggle + Join button */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setSearchType('movie');
                  setSearchQuery('');
                }}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  searchType === 'movie'
                    ? 'bg-pink-500 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Movies
              </button>
              {/*<button*/}
              {/*  onClick={() => {*/}
              {/*    setSearchType('tv');*/}
              {/*    setSearchQuery('');*/}
              {/*  }}*/}
              {/*  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${*/}
              {/*    searchType === 'tv'*/}
              {/*      ? 'bg-pink-500 text-white'*/}
              {/*      : 'text-gray-400 hover:text-white'*/}
              {/*  }`}*/}
              {/*>*/}
              {/*  TV Shows*/}
              {/*</button>*/}
            </div>

            <button
              onClick={() => setShowJoinModal(true)}
              className="px-4 py-2 bg-purple-500/20 text-purple-400 rounded-lg hover:bg-purple-500/30 transition-colors font-medium text-sm"
            >
              Join Room
            </button>
          </div>

          {/* Search bar */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search for ${searchType === 'movie' ? 'movies' : 'TV shows'}...`}
              className="w-full px-5 py-4 pl-12 bg-[#1a1a1a] border border-gray-800 rounded-2xl
                       text-white text-lg placeholder-gray-500 focus:outline-none focus:border-pink-500
                       transition-colors"
            />
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">
              {isSearching ? (
                <div className="w-5 h-5 border-2 border-gray-500 border-t-pink-500 rounded-full animate-spin" />
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              )}
            </div>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Section title */}
        <h2 className="text-xl font-semibold text-white mb-4">
          {searchQuery.trim()
            ? `Search results for "${searchQuery}"`
            : `Popular ${searchType === 'movie' ? 'Movies' : 'TV Shows'}`}
        </h2>

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Results grid */}
        {displayContent.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {displayContent.map((item) => (
              <ContentCard
                key={item.id}
                item={item}
                type={searchType}
                onSelect={handleSelectContent}
                getPosterUrl={getPosterUrl}
                disabled={loading || !isConnected}
              />
            ))}
          </div>
        ) : searchQuery.trim() && !isSearching ? (
          <div className="text-center py-12 text-gray-500">
            <p className="text-4xl mb-3">🔍</p>
            <p>No results found for "{searchQuery}"</p>
          </div>
        ) : null}

        {/* Loading overlay */}
        {loading && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="bg-[#1a1a1a] rounded-2xl p-8 text-center">
              <div className="w-12 h-12 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-white font-medium">Creating room...</p>
            </div>
          </div>
        )}

        {/* How it works section */}
        <div className="mt-12 pt-8 border-t border-gray-800">
          <h3 className="text-lg font-semibold text-white mb-6 text-center">How it works</h3>
          <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-12">
            <Step number={1} title="Pick a movie" description="Search and click on any movie or TV show" />
            <Arrow />
            <Step number={2} title="Share the code" description="Send the 6-character room code to your partner" />
            <Arrow />
            <Step number={3} title="Watch together" description="Video playback syncs automatically!" />
          </div>
        </div>
      </main>

      {/* Join Room Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setShowJoinModal(false)}>
          <div className="bg-[#1a1a1a] rounded-2xl p-6 w-full max-w-sm" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-semibold text-white mb-4">Join a Room</h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Room Code
              </label>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => { setJoinCode(e.target.value.toUpperCase()); setError(''); }}
                placeholder="ABC123"
                maxLength={6}
                className="w-full px-4 py-3 bg-[#252525] border border-gray-700 rounded-xl
                         text-white placeholder-gray-500 focus:outline-none focus:border-pink-500
                         transition-colors text-center text-2xl tracking-widest font-mono uppercase"
                autoFocus
              />
              <p className="text-xs text-gray-500 mt-2 text-center">
                Enter the 6-character code from your partner
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm text-center">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => { setShowJoinModal(false); setError(''); setJoinCode(''); }}
                className="flex-1 py-3 bg-gray-700 rounded-xl font-medium text-white hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleJoinRoom}
                disabled={loading || !isConnected || joinCode.length !== 6}
                className="flex-1 py-3 bg-gradient-to-r from-pink-500 to-purple-500
                         rounded-xl font-medium text-white hover:opacity-90 transition-opacity
                         disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Joining...' : 'Join'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TV Show Episode Selection Modal */}
      {showEpisodeModal && selectedShow && (
        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
          onClick={() => setShowEpisodeModal(false)}
        >
          <div
              className="bg-[#1a1a1a] rounded-2xl p-6 w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-4 mb-6">
                {selectedShow.poster_path && (
                  <img
                    src={getPosterUrl(selectedShow.poster_path, 'w154')}
                    alt={selectedShow.name}
                    className="w-20 h-30 rounded-lg object-cover"
                  />
                )}
                <div>
                <h3 className="text-xl font-semibold text-white">{selectedShow.name}</h3>
                <p className="text-gray-400 text-sm">Select season and episode</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Season
                </label>
                <select
                  value={selectedSeason}
                  onChange={(e) => setSelectedSeason(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-[#252525] border border-gray-700 rounded-xl
                           text-white focus:outline-none focus:border-pink-500 transition-colors"
                >
                  {[...Array(20)].map((_, i) => (
                    <option key={i + 1} value={i + 1}>Season {i + 1}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Episode
                </label>
                <select
                  value={selectedEpisode}
                  onChange={(e) => setSelectedEpisode(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-[#252525] border border-gray-700 rounded-xl
                           text-white focus:outline-none focus:border-pink-500 transition-colors"
                >
                  {[...Array(30)].map((_, i) => (
                    <option key={i + 1} value={i + 1}>Episode {i + 1}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowEpisodeModal(false)}
                className="flex-1 py-3 bg-gray-700 rounded-xl font-medium text-white hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleStartTVShow}
                disabled={loading || !isConnected}
                className="flex-1 py-3 bg-gradient-to-r from-pink-500 to-purple-500
                         rounded-xl font-medium text-white hover:opacity-90 transition-opacity
                         disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Start Watching
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Content Card Component (works for both movies and TV shows)
function ContentCard({ item, type, onSelect, getPosterUrl, disabled }) {
  const title = item.title || item.name;
  const year = (item.release_date || item.first_air_date || '').split('-')[0];
  const rating = item.vote_average?.toFixed(1);
  const posterUrl = getPosterUrl(item.poster_path);

  return (
    <button
      onClick={() => onSelect(item)}
      disabled={disabled}
      className="group relative bg-[#1a1a1a] rounded-xl overflow-hidden transition-all hover:scale-105 hover:ring-2 hover:ring-pink-500 disabled:opacity-50 disabled:cursor-not-allowed text-left"
    >
      {/* Poster */}
      <div className="aspect-[2/3] bg-gray-800">
        {posterUrl ? (
          <img
            src={posterUrl}
            alt={title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl">
            {type === 'tv' ? '' : ''}
          </div>
        )}
      </div>

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
        <div className="w-full">
          <p className="text-white font-medium text-sm leading-tight mb-1">{title}</p>
          <div className="flex items-center gap-2 text-xs text-gray-300">
            {year && <span>{year}</span>}
            {rating && rating > 0 && (
              <span className="flex items-center gap-1">
                <span className="text-yellow-500">★</span> {rating}
              </span>
            )}
          </div>
          <div className="mt-2 py-1.5 bg-pink-500 rounded-lg text-white text-xs font-medium text-center">
            Watch Together
          </div>
        </div>
      </div>

      {/* Rating badge */}
      {rating && rating > 0 && (
        <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm px-1.5 py-0.5 rounded text-xs text-yellow-500 font-medium">
          ★ {rating}
        </div>
      )}

      {/* Type badge */}
      {type === 'tv' && (
        <div className="absolute top-2 left-2 bg-purple-500/80 backdrop-blur-sm px-1.5 py-0.5 rounded text-xs text-white font-medium">
          TV
        </div>
      )}
    </button>
  );
}

// Step Component
function Step({ number, title, description }) {
  return (
    <div className="flex flex-col items-center text-center max-w-[150px]">
      <div className="w-12 h-12 bg-gradient-to-br from-pink-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-lg mb-3">
        {number}
      </div>
      <p className="font-medium text-white mb-1">{title}</p>
      <p className="text-xs text-gray-400">{description}</p>
    </div>
  );
}

// Arrow Component
function Arrow() {
  return (
    <div className="hidden md:block text-gray-600 text-2xl">→</div>
  );
}
