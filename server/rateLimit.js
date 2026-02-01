

const rateLimiter = new Map();
const RATE_LIMIT = 30;

export function checkRateLimit(socketId) {
    const count = rateLimiter.get(socketId) || 0;
    if (count > RATE_LIMIT) {
        return false;
    }
    rateLimiter.set(socketId, count + 1);
    return true;
}

export function initRateLimiter() {
    setInterval(() => rateLimiter.clear(), 1000);
}

export function cleanupRateLimit(socketId) {
    rateLimiter.delete(socketId);
}