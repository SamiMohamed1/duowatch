import { getRoomBySocketId } from '../roomManager.js';
import { checkRateLimit } from '../rateLimit.js';
import { config } from '../config.js';

function sanitizeMessage(message) {
    return String(message)
        .slice(0, config.MESSAGE_MAX_LENGTH)
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

export function setupChatEvents(io, socket) {
    const handler = (handle) => {
        return (data) => {
            const result = getRoomBySocketId(socket.id);
            if (!checkRateLimit(socket.id)) return;
            if (!result) return;
            handle(result.roomId, data);
        };
    };

    socket.on('chat_message', handler((roomId, data) => {
        const { message } = data;

        io.to(roomId).emit('chat_message', {
            senderId: socket.id,
            message: sanitizeMessage(message),
            timestamp: Date.now()
        });
    }));

}
