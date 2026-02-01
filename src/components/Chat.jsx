import { useState, useRef, useEffect } from 'react';
import { db } from '../stores/datastore.js';
import { useSocketContext } from '../context/SocketContext';

export default function Chat() {
  const { messages, addMessage, partnerOnline } = db();
  const { sendChatMessage } = useSocketContext();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);


  // Add message local and then to server
  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const message = input.trim();

    // Add message locally first for instant feedback
    addMessage({
      text: message,
      isMe: true,
      timestamp: Date.now()
    });

    // Send to server
    sendChatMessage(message);

    setInput('');
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="bg-[#1a1a1a] rounded-xl flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-gray-800">
        <h3 className="font-medium text-gray-300">Chat</h3>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <p>No messages yet</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.isMe ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] px-3 py-2 rounded-2xl ${
                  msg.isMe 
                    ? 'bg-pink-500 text-white rounded-br-md' 
                    : 'bg-gray-700 text-white rounded-bl-md'
                }`}
              >
                <p className="text-sm">{msg.text}</p>
                <p className={`text-xs mt-1 ${msg.isMe ? 'text-pink-200' : 'text-gray-400'}`}>
                  {formatTime(msg.timestamp)}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="p-3 border-t border-gray-800">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2 bg-[#252525] border border-gray-700 rounded-full
                     text-white placeholder-gray-500 focus:outline-none focus:border-pink-500
                     transition-colors"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="px-4 py-2 bg-pink-500 rounded-full text-white font-medium
                     hover:bg-pink-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}

