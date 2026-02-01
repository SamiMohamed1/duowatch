import {getRoomBySocketId, updateUserState} from '../roomManager.js';
import {checkRateLimit} from '../rateLimit.js';

export function setupPlayerEvents(io, socket) {
    const handler = (handle) => {
        return (data) => {
            const result = getRoomBySocketId(socket.id);
            if (!checkRateLimit(socket.id)) return;
            if (!result) return;
            handle(result.roomId, data);
        };
    };

    const getPlayerState = (eventType) => {
        const stateMap = {
            'play': 'playing',
            'pause': 'paused'
        };
        return stateMap[eventType];
    };

    socket.on('player_event', handler((roomId, data) => {
        const {event, currentTime, duration} = data;

        updateUserState(roomId, socket.id, {
            time: currentTime,
            state: getPlayerState(event)
        });

        socket.to(roomId).emit('partner_player_event', {
            event, currentTime, duration, timestamp: Date.now()
        });
    }));

    socket.on('time_update', handler((roomId, data) => {
        const {currentTime, duration} = data;

        updateUserState(roomId, socket.id, {
            time: currentTime
        });

        socket.to(roomId).emit('partner_time_update', {
            currentTime, duration, timestamp: Date.now()
        });
    }));

    socket.on('host_play', handler((roomId, data) => {
        const {currentTime} = data;

        console.log(`[Socket] host_play from ${socket.id} in room ${roomId} at ${currentTime}s`);

        updateUserState(roomId, socket.id, {
            time: currentTime,
            state: getPlayerState('play')
        });

        socket.to(roomId).emit('host_play', {
            currentTime, timestamp: Date.now()
        });
    }));

    socket.on('host_pause', handler((roomId, data) => {
        const {currentTime} = data;

        updateUserState(roomId, socket.id, {
            time: currentTime,
            state: getPlayerState('pause')
        });

        socket.to(roomId).emit('host_pause', {
            currentTime, timestamp: Date.now()
        });
    }));

    socket.on('host_seek', handler((roomId, data) => {
        const {currentTime} = data;

        updateUserState(roomId, socket.id, {
            time: currentTime
        });

        socket.to(roomId).emit('host_seek', {
            currentTime, timestamp: Date.now()
        });
    }));

    socket.on('host_time_sync', handler((roomId, data) => {
        const {currentTime} = data;

        updateUserState(roomId, socket.id, {
            time: currentTime
        });

        socket.to(roomId).emit('host_time_sync', {
            currentTime, timestamp: Date.now()
        });
    }));
}
