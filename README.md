# InterviewAI — AI-Powered Mock Interview Platform

InterviewAI is a modern, comprehensive platform designed to help software engineers master their technical interviews. It combines AI-driven behavioral mock interviews, a real-time collaborative coding environment, and an ATS resume optimizer into one seamless experience.

This repository is structured as a **monorepo**, containing both the React frontend and the Express/Node.js backend.

---

##  Key Features

- **AI Voice Panels:** Conduct realistic interviews using voice or text. The simulator handles stateful, conversation-aware dialogs — grilling you on edge cases and depth just like in actual engineering loops, powered by Google's Gemini AI.
- **Multi-language Compiler:** Write code in 9+ languages (including JS, Python, Go, Rust, Java, and C++) with custom standard inputs and dynamic output consoles.
- **WebRTC Peer Rooms:** Connect with peers worldwide in collaborative practice rooms. Share practice links, stream video/audio P2P, chat in real-time, and sync code editor changes instantly.
- **ATS Resume Optimizer:** Upload your resume (PDF) and target job description to get a comprehensive compatibility score, missing keywords analysis, and formatting feedback to beat the ATS.
- **Performance Analytics:** Track your improvement over time with score trends, topic breakdowns, and session history stored in your personal dashboard.

##  Project Structure

```
mock-interview-platform/
├── client/                 # React frontend (Vite, TailwindCSS)
│   ├── src/                # Frontend source code
│   ├── package.json        # Frontend dependencies
│   └── README.md           # Frontend-specific documentation
├── server/                 # Node.js/Express backend (MongoDB, Socket.io)
│   ├── config/             # Database and app config
│   ├── controllers/        # Route controllers
│   ├── models/             # Mongoose schemas
│   ├── sockets/            # WebRTC and Socket.io events
│   ├── package.json        # Backend dependencies
│   └── Readme.md           # Backend-specific documentation
└── DEPLOYMENT.md           # Deployment instructions for Vercel, Netlify, Render, etc.
```

##  Technology Stack

- **Frontend:** React 19, Vite, Tailwind CSS 4, Zustand (State Management), Monaco Editor, Socket.io-client.
- **Backend:** Node.js, Express, MongoDB (Mongoose), Socket.io (WebSockets), JWT (Authentication).
- **APIs & Integrations:** Google Gemini API (AI Feedback), JDoodle API (Code Compilation), WebRTC (Peer-to-Peer Video/Audio).

##  Getting Started Locally

To run the full stack locally on your machine, you need to start both the frontend and backend servers.

### 1. Backend Setup
1. Navigate to the `server` directory: `cd server`
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env` and fill in your keys (MongoDB, Gemini API, JDoodle, JWT Secret).
4. Start the development server: `npm run dev` (Runs on `http://localhost:5000`)

### 2. Frontend Setup
1. Open a new terminal and navigate to the `client` directory: `cd client`
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env` (or create one) and set `VITE_API_URL=http://localhost:5000`.
4. Start the Vite development server: `npm run dev` (Runs on `http://localhost:5173`)

##  Security & Environment Variables

All sensitive API keys and secrets are strictly managed using `.env` files. Ensure you **never commit your `.env` files to version control**. Global and folder-level `.gitignore` files have been configured to prevent accidental leaks.

For deployment instructions, please refer to the `DEPLOYMENT.md` file located at the root of the repository.

---
*Built to help engineers land their dream roles.*
