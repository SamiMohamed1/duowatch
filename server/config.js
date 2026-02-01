import dotenv from 'dotenv';

dotenv.config();

export const config = {
    PORT: process.env.PORT || 3001,
    CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
    RATE_LIMIT: 30, // messages per second
    MESSAGE_MAX_LENGTH: 500
};
