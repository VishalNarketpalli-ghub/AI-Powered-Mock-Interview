# InterviewAI — Frontend Client

This is the React frontend for the InterviewAI platform. It is built using modern tooling including **Vite**, **React 19**, and **Tailwind CSS 4**.

##  Features

- **Premium UI/UX:** Responsive, dark-mode-first aesthetic with smooth micro-animations.
- **Real-time Editor:** Integrated Monaco Editor for a VSCode-like coding experience in the browser.
- **Live Collaboration:** WebRTC and Socket.io integrations for peer-to-peer audio, video, and real-time cursor syncing.
- **Interactive Dashboards:** Dynamic charts (Recharts) and analytics tracking user performance.

##  Tech Stack

- **Framework:** React 19
- **Build Tool:** Vite
- **Styling:** Tailwind CSS (v4)
- **Routing:** React Router DOM
- **State Management:** Zustand
- **Code Editor:** `@monaco-editor/react`
- **Networking:** Axios, Socket.io-client

##  Getting Started

### Prerequisites
Make sure you have Node.js installed (v18+ recommended).

### Installation
1. Clone the repository and navigate to the `client` directory.
2. Install the required dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the root of the `client` directory and configure the backend URL:
   ```env
   VITE_API_URL=http://localhost:5000
   ```

### Development Server
Run the local development server with Hot Module Replacement (HMR):
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) to view it in your browser.

### Building for Production
To create an optimized production build:
```bash
npm run build
```
The build artifacts will be stored in the `dist/` directory. You can preview the production build locally using `npm run preview`.

##  Environment Variables

- `VITE_API_URL`: The base URL pointing to the backend Express server. This is essential for authentication, AI feedback requests, and WebSocket connections.

**Note:** The `.env` file is excluded via `.gitignore` to ensure production endpoints and variables remain secure.
