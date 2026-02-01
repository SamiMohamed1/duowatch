import { getRoomBySocketId, setUserReady } from '../roomManager.js';

export function setupReadyEvents(io, socket) {
    socket.on('ready', (data, callback) => {
        const result = getRoomBySocketId(socket.id);
        const { roomId } = result;
        if (!roomId) {
            if (callback) callback({ error: 'No room' });
            return;
        }

        const isReady = setUserReady(roomId, socket.id, true);
        if (isReady) {
            socket.to(roomId).emit('partner_ready', {
                roomOwnerId: socket.id,
                allReady: isReady.allReady,
                timestamp: Date.now()
            });

            if (isReady.allReady) {
                io.to(roomId).emit('start_countdown', {
                    countdown: 3,
                    timestamp: Date.now()
                });
            }

            if (callback) callback({ success: true, allReady: isReady.allReady });
        }
    });

    socket.on('unready', () => {
        const result = getRoomBySocketId(socket.id);
        if (!result) return;

        const { roomId } = result;
        setUserReady(roomId, socket.id, false);

        socket.to(roomId).emit('partner_unready', {
            roomOwnerId: socket.id,
            timestamp: Date.now()
        });
    });
}
