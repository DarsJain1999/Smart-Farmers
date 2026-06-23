# Frontend - Smart Farmers Marketplace

Frontend app built with React, Vite, Redux, and Axios.

## Setup

1. Install dependencies:
   ```bash
   cd Frontend
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```

## Available Scripts

- `npm run dev` — start Vite development server
- `npm run build` — create production build
- `npm run preview` — preview production build
- `npm run lint` — run ESLint on the frontend source

## Notes

- Frontend proxy is configured in `vite.config.js` to forward `/api` to `http://localhost:5000`
- The app expects the backend API on port `5000` by default
- Do not commit `node_modules/` or generated `dist/`
