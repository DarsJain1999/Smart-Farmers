# Smart Farmers Marketplace

A full-stack marketplace for agricultural buyers, sellers, subscriptions, real-time chat, bidding, and admin features.

## Project Structure

- `Backend/` — Express.js backend with MySQL database support, JWT authentication, WebSockets for live chat, and API routes.
- `Frontend/` — React + Vite frontend with Redux state management, page routing, forms, and API service integration.

## Setup

### Backend

1. Open a terminal in `Backend/`
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy the example environment file:
   ```bash
   copy .env.example .env
   ```
4. Update `.env` values for your database and secrets.
5. Start the server:
   ```bash
   npm run dev
   ```

The backend server listens on `http://localhost:5000` by default.

### Frontend

1. Open a terminal in `Frontend/`
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the frontend dev server:
   ```bash
   npm run dev
   ```

The frontend is configured to proxy API requests to the backend on `http://localhost:5000`.

## Environment

### Backend required variables

- `PORT` — backend port (default `5000`)
- `DATABASE_URL` — MySQL connection string, e.g. `mysql://root:password@localhost:3306/farmer_db`
- `JWT_SECRET` — secret for access tokens
- `JWT_EXPIRE` — access token expiration, e.g. `15m`
- `JWT_REFRESH_SECRET` — secret for refresh tokens
- `JWT_REFRESH_EXPIRE` — refresh token expiration, e.g. `7d`
- `NODE_ENV` — `development` or `production`

> The backend can fall back to an in-memory mock database if the MySQL connection is unavailable.

## Running the App

- Start backend first in `Backend/`
- Start frontend next in `Frontend/`
- Open the frontend URL from Vite after build

## Notes

- Do not commit `.env` files or `node_modules`
- `Frontend/vite.config.js` proxies `/api` requests to the backend
- Use `npm run build` in `Frontend/` to create a production build

## Recommended Files

- `.gitignore` — root-level ignore rules
- `Backend/.env.example` — example backend environment settings
- `Backend/README.md` — backend-specific setup
- `Frontend/README.md` — frontend-specific setup
