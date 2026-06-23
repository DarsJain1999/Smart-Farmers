# Backend - Smart Farmers Marketplace

Backend API for the Smart Farmers marketplace.

## Setup

1. Install dependencies:
   ```bash
   cd Backend
   npm install
   ```
2. Copy `.env.example` to `.env`
3. Modify `.env` values for your database and secrets
4. Start the server:
   ```bash
   npm run dev
   ```

## Available Scripts

- `npm start` — start the backend in production mode
- `npm run dev` — start backend with `nodemon`

## Environment Variables

- `PORT` — default `5000`
- `DATABASE_URL` — MySQL connection string
- `JWT_SECRET` — access token secret
- `JWT_EXPIRE` — access token expiration
- `JWT_REFRESH_SECRET` — refresh token secret
- `JWT_REFRESH_EXPIRE` — refresh token expiration
- `NODE_ENV` — `development` or `production`

## Notes

- The backend loads `.env` using `dotenv`
- If MySQL is unavailable, the backend falls back to an in-memory mock database
- API routes are exposed under `/api`
- WebSocket support is enabled via `socket.io`
