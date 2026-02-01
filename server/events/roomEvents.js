import {createRoom, joinRoom, leaveRoom, getRoomBySocketId} from '../roomManager.js';

export function setupRoomEvents(io, socket) {

    socket.on('create_room', (data, callback) => {
        const room = createRoom(socket.id, data);
        socket.join(room.id);
        if (callback) {
            callback({success: true, roomId: room.id, mediaInfo: room.mediaInfo});
        }
    });

    socket.on('join_room', (data, callback) => {
        const {roomId} = data;
        const result = joinRoom(roomId, socket.id);
        if (result.error) {
            if (callback) callback({error: result.error, code: result.code});
            return;
        }
        socket.join(roomId);
        socket.to(roomId).emit('partner_joined', {
            roomOwnerId: socket.id, timestamp: Date.now()
        });

        if (callback) {
            callback({
                success: true, roomId, mediaInfo: result.room.mediaInfo, partnerOnline: result.room.users.size > 1
            });
        }

    });

    socket.on('leave_room', (data, callback) => {
        const result = getRoomBySocketId(socket.id);
        if (result) {
            const {roomId} = result;
            socket.to(roomId).emit('partner_left', {
                roomOwnerId: socket.id, timestamp: Date.now()
            });
            socket.leave(roomId);
            leaveRoom(roomId, socket.id);
        }
        if (callback) callback({success: true});
    });
}
