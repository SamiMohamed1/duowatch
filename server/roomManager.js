import {nanoid} from 'nanoid';

// Store all active rooms
const rooms = new Map();

/**
 * Create a new room
 * @param {string} roomOwnerId - Socket ID of the room creator
 * @param {Object} mediaInfo - Movie/TV show information
 * @returns {Object} Room data
 */
export function createRoom(socketId, mediaInfo) {
    const roomId = nanoid(6).toUpperCase();

    const room = {
        id: roomId,
        host: socketId,
        users: new Map([[socketId, {ready: false, time: 0, state: 'paused'}]]),
        mediaInfo: mediaInfo,
        createdAt: Date.now(),
        state: 'waiting' // waiting | ready | playing | paused
    };

    rooms.set(roomId, room);
    return room;
}

/**
 * Join an existing room
 * @param {string} roomId - Room ID to join
 * @param {string} socketId - Socket ID of the user joining
 * @returns {Object} Result with success/error
 */
export function joinRoom(roomId, socketId) {
    const room = rooms.get(roomId);
    if (!room) {
        return {error: 'Room not found', code: 'NOT_FOUND'};
    }
    if (room.users.size >= 2) {
        return {error: 'Room is full', code: 'ROOM_FULL'};
    }
    room.users.set(socketId, {ready: false, time: 0, state: 'paused'});

    return {success: true, room};
}

/**
 * Leave a room
 * @param {string} roomId - Room ID to leave
 * @param {string} socketId - Socket ID of the user leaving
 * @returns {boolean} Whether the room was deleted
 */
export function leaveRoom(roomId, socketId) {
    const room = rooms.get(roomId);
    if (!room) return false;

    room.users.delete(socketId);

    if (room.users.size === 0) {
        rooms.delete(roomId);
        return true;
    }
    if (room.host === socketId) {
        room.host = room.users.keys().next().value;
    }

    return false;
}

/**
 * Get room by socket ID
 * @param {string} socketId - Socket ID
 * @returns {Object|null} Room data or null
 */
export function getRoomBySocketId(socketId) {
    for (const [roomId, room] of rooms) {
        if (room.users.has(socketId)) {
            return {roomId, room};
        }
    }
    return null;
}

/**
 * Set user ready status
 * @param {string} roomId - Room ID
 * @param {string} socketId - Socket ID
 * @param {boolean} ready - Ready status
 */
export function setUserReady(roomId, socketId, ready) {
    const room = rooms.get(roomId);
    const user = rooms.get(roomId).users.get(socketId);
    if (!user) return null;

    user.ready = ready;
    const allReady = Array.from(room.users.values()).every(u => u.ready);
    return {allReady, room};
}

/**
 * Update user playback state
 * @param {string} roomId - Room ID
 * @param {string} socketId - Socket ID
 * @param {Object} state - Playback state { time, state }
 */
export function updateUserState(roomId, socketId, state) {
    const room = rooms.get(roomId);
    if (!room) return null;
    const user = room.users.get(socketId);
    if (!user) return null;

    if (state.time !== undefined) user.time = state.time;
    if (state.state !== undefined) user.state = state.state;

    return {room, user};
}


