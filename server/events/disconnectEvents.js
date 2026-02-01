import { getRoomBySocketId, leaveRoom } from '../roomManager.js';
import { cleanupRateLimit } from '../rateLimit.js';

export function setupDisconnectEvents(socket) {
    socket.on('disconnect', () => {

        const room = getRoomBySocketId(socket.id);
        if (room) {
            const roomId = room.roomId;
            socket.to(roomId).emit('partner_disconnected', {
                roomOwnerId: socket.id,
                timestamp: Date.now()
            });
            leaveRoom(roomId, socket.id);
        }

        cleanupRateLimit(socket.id);
    });
}
