import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import { getInterviewById, deleteInterview } from "../services/interviewService";
import toast from "react-hot-toast";
import { 
  ArrowLeft, 
  Trash2, 
  Play, 
  Calendar, 
  HelpCircle,
  Cpu,
  Bookmark,
  Lock,
  Info
} from "lucide-react";

const InterviewDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchInterview = async () => {
    try {
      const data = await getInterviewById(id);
      setInterview(data);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load interview details");
      navigate("/interviews");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInterview();
  }, [id]);

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this interview session? This action cannot be undone.")) {
      return;
    }

    try {
      await deleteInterview(id);
      toast.success("Interview session deleted successfully");
      navigate("/interviews");
    } catch (error) {
      toast.error(error.response?.data?.message || "Deletion failed");
    }
  };


  const handleStartSession = () => {
    if (interview.status === 'completed') {
      navigate(`/interviews/${id}/feedback`);
    } else {
      navigate(`/interviews/${id}/session`);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-[70vh]">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!interview) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-gray-400">Interview session not found.</p>
          <Link to="/interviews" className="text-brand-400 hover:underline mt-4 inline-block">
            Back to Interviews
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Navigation & Actions */}
        <div className="flex items-center justify-between">
          <Link 
            to="/interviews" 
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to sessions
          </Link>
          
          <button
            onClick={handleDelete}
            className="flex items-center gap-2 bg-red-950/40 border border-red-900/60 hover:bg-red-900/40 text-red-400 text-xs px-3.5 py-2 rounded-xl transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Workspace
          </button>
        </div>

        {/* Master Panel Header */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Cpu className="w-32 h-32 text-brand-500" />
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4 relative z-10">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="text-xs bg-brand-950 text-brand-400 border border-brand-900/50 px-2.5 py-1 rounded-md capitalize font-medium">
                  {interview.type} Mode
                </span>
                <span className={`text-xs px-2.5 py-1 rounded-md border font-medium capitalize ${
                  interview.difficulty === "easy" ? "bg-green-950 text-green-400 border-green-900/50" :
                  interview.difficulty === "medium" ? "bg-yellow-950 text-yellow-400 border-yellow-900/50" :
                  "bg-red-950 text-red-400 border-red-900/50"
                }`}>
                  {interview.difficulty}
                </span>
              </div>
              
              <h1 className="text-2xl font-bold text-white">{interview.role}</h1>
              
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-400 pt-1">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-gray-500" />
                  Generated: {new Date(interview.createdAt).toLocaleDateString()}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <HelpCircle className="w-3.5 h-3.5 text-gray-500" />
                  {interview.questions.length} questions loaded
                </span>
                <span>•</span>
                <span className="capitalize">
                  Status: <strong className="text-brand-400 font-medium">{interview.status}</strong>
                </span>
              </div>
            </div>

            <button
              onClick={handleStartSession}
              className="flex items-center gap-2 bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-700 hover:to-brand-800 text-white text-sm px-6 py-3 rounded-xl font-semibold shadow-lg shadow-brand-500/10 hover:shadow-brand-500/20 transition duration-300"
            >
              <Play className="w-4 h-4 fill-white" />
              {interview.status === 'completed'
                ? 'View Results'
                : interview.status === 'in-progress'
                  ? 'Resume Interview'
                  : 'Begin Interview'}
            </button>
          </div>

          {/* Tech Stack List */}
          {interview.techStack && interview.techStack.length > 0 && (
            <div className="mt-6 pt-5 border-t border-gray-800/60 relative z-10">
              <p className="text-xs text-gray-400 mb-2.5 font-medium flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-gray-500" /> Tech stack scope:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {interview.techStack.map((tech) => (
                  <span 
                    key={tech} 
                    className="text-xs bg-gray-950 border border-gray-800 text-gray-300 px-3 py-1 rounded-full font-medium"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Interview Ready Panel */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Info className="w-4 h-4 text-brand-400" />
            Interview Details
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="bg-gray-950 rounded-xl p-4 space-y-1">
              <p className="text-[10px] text-gray-500 uppercase tracking-wider">Questions</p>
              <p className="text-2xl font-bold text-white">{interview.questions.length}</p>
              <p className="text-xs text-gray-500">prepared for you</p>
            </div>
            <div className="bg-gray-950 rounded-xl p-4 space-y-1">
              <p className="text-[10px] text-gray-500 uppercase tracking-wider">Difficulty</p>
              <p className={`text-sm font-bold capitalize ${
                interview.difficulty === 'easy' ? 'text-green-400' :
                interview.difficulty === 'medium' ? 'text-yellow-400' : 'text-red-400'
              }`}>{interview.difficulty}</p>
              <p className="text-xs text-gray-500">level set</p>
            </div>
            <div className="bg-gray-950 rounded-xl p-4 space-y-1">
              <p className="text-[10px] text-gray-500 uppercase tracking-wider">Format</p>
              <p className="text-sm font-bold text-white capitalize">{interview.type}</p>
              <p className="text-xs text-gray-500">interview type</p>
            </div>
          </div>

          {/* Locked notice */}
          <div className="flex items-start gap-3 bg-brand-950/30 border border-brand-900/40 rounded-xl p-4">
            <Lock className="w-4 h-4 text-brand-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-gray-400 leading-relaxed">
              Questions and AI model answers are <span className="text-brand-400 font-medium">unlocked after you complete the interview</span>. This ensures your responses are authentic and unbiased — giving you the most accurate performance feedback.
            </p>
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default InterviewDetail;
