import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Interviews from "./pages/Interviews";
import NewInterview from "./pages/NewInterview";
import InterviewDetail from "./pages/InterviewDetail";
import Resume from "./pages/Resume";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import Room from "./pages/Room";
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
                <Route path="/interviews/:id" element={<InterviewDetail />} />
                <Route path="/resume" element={<Resume />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/room" element={<Room />} />
            </Route>
        </Routes>
    );
}

export default App;

