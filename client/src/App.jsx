import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Interviews from "./pages/Interviews";
import NewInterview from "./pages/NewInterview";
import InterviewDetail from "./pages/InterviewDetail";
import InterviewSession from "./pages/InterviewSession";
import InterviewFeedback from "./pages/InterviewFeedback";
import Resume from "./pages/Resume";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import Room from "./pages/Room";
import RoomLobby from "./pages/RoomLobby";
import ProtectedRoute from "./routes/ProtectedRoute";

function App() {
    return (
        <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected Routes (nested under ProtectedRoute Layout) */}
            <Route element={<ProtectedRoute />}>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/interviews" element={<Interviews />} />
                <Route path="/interviews/new" element={<NewInterview />} />
                {/* NOTE: /interviews/:id/session and /interviews/:id/feedback MUST
                    be declared before /interviews/:id to prevent React Router from
                    treating 'session' and 'feedback' as dynamic :id values. */}
                <Route path="/interviews/:id/session"  element={<InterviewSession />} />
                <Route path="/interviews/:id/feedback" element={<InterviewFeedback />} />
                <Route path="/interviews/:id" element={<InterviewDetail />} />
                <Route path="/resume" element={<Resume />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/room" element={<RoomLobby />} />
                <Route path="/room/:roomId" element={<Room />} />
            </Route>
        </Routes>
    );
}

export default App;
