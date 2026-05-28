# InterviewAI — Backend Server

This is the Node.js/Express backend for the InterviewAI platform. It serves as the core API handling authentication, real-time WebSockets, AI model interactions, and remote code execution proxying.

##  Features

- **Secure Authentication:** JWT-based authentication with bcrypt password hashing and secure cookie management.
- **Real-time Infrastructure:** Socket.io server managing WebRTC signaling, live chat, and synchronized Monaco editor states.
- **AI Integration:** Direct integration with the Google Gemini API for processing interview transcripts, evaluating system design answers, and analyzing resumes.
- **Code Execution:** Proxies code execution requests to the JDoodle API, allowing users to compile and run code in 9+ languages safely.
- **File Parsing:** Parses PDF resumes securely using `pdf-parse` for ATS compatibility checks.

##  Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB via Mongoose
- **WebSockets:** Socket.io
- **Security:** Helmet, Express-Rate-Limit, CORS
- **APIs:** Google Gemini API, JDoodle API

##  Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- A MongoDB cluster (e.g., MongoDB Atlas)

### Installation
1. Navigate to the `server` directory.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy the example environment file to `.env`:
   ```bash
   cp .env.example .env
   ```
4. Fill out the `.env` file with your specific database credentials, JWT secret, and API keys.

### Development
Start the server in development mode (using `nodemon` for auto-restarts):
```bash
npm run dev
```

### Production
Start the server in production mode:
```bash
npm start
```

##  Security & Environment Variables

The backend relies on several critical environment variables. **Do not commit these to source control**. Ensure they are configured securely in your deployment environment (e.g., Render, Railway).

Required `.env` variables:
- `MONGO_URI`: MongoDB connection string.
- `JWT_SECRET`: Secure cryptographic string for token signing.
- `CLIENT_URL`: The URL of your deployed frontend (vital for CORS and WebSockets).
- `GEMINI_API_KEY`: API key for Google Gemini AI.
- `JDOODLE_CLIENT_ID` & `JDOODLE_CLIENT_SECRET`: Credentials for remote code compilation.

*Note: `uploads/` and `.env` are strictly ignored in the repository via `.gitignore`.*
