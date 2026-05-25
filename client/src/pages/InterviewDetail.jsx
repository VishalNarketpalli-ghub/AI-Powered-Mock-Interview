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
  ChevronDown,
  ChevronUp,
  Cpu,
  Bookmark,
  Sparkles
} from "lucide-react";

const InterviewDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedQuestions, setExpandedQuestions] = useState({});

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

  const toggleQuestion = (idx) => {
    setExpandedQuestions(prev => ({
      ...prev,
      [idx]: !prev[idx]
    }));
  };

  const handleStartSession = () => {
    toast.success("Initializing practice workspace...");
    navigate(`/room?id=${id}`);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-[70vh]">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!interview) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-gray-400">Interview session not found.</p>
          <Link to="/interviews" className="text-blue-400 hover:underline mt-4 inline-block">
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
            <Cpu className="w-32 h-32 text-blue-500" />
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4 relative z-10">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="text-xs bg-blue-950 text-blue-400 border border-blue-900/50 px-2.5 py-1 rounded-md capitalize font-medium">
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
                  Status: <strong className="text-blue-400 font-medium">{interview.status}</strong>
                </span>
              </div>
            </div>

            <button
              onClick={handleStartSession}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm px-6 py-3 rounded-xl font-semibold shadow-lg shadow-blue-500/10 hover:shadow-blue-500/20 transition duration-300"
            >
              <Play className="w-4 h-4 fill-white" />
              Begin Interview Session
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

        {/* Questions Header */}
        <div className="pt-2">
          <h2 className="text-base font-bold text-white mb-1 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-blue-400" />
            AI Generated Questions
          </h2>
          <p className="text-xs text-gray-400">
            Click on a question to reveal the recommended AI model answer. Prepare your responses before starting.
          </p>
        </div>

        {/* Questions List */}
        <div className="space-y-4">
          {interview.questions.map((q, idx) => {
            const isExpanded = !!expandedQuestions[idx];
            
            return (
              <div 
                key={q._id || idx}
                className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden transition-all duration-300"
              >
                {/* Accordion Trigger */}
                <button
                  onClick={() => toggleQuestion(idx)}
                  className="w-full flex items-start justify-between gap-4 p-5 text-left hover:bg-gray-800/40 transition duration-200"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-blue-400">
                        Question {idx + 1}
                      </span>
                      {q.topic && (
                        <span className="text-[10px] bg-gray-950 border border-gray-800 text-gray-400 px-2 py-0.5 rounded-md font-medium">
                          {q.topic}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-white leading-relaxed">
                      {q.question}
                    </p>
                  </div>
                  <div className="text-gray-500 mt-1 flex-shrink-0">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>

                {/* Collapsible AI Suggested Answer */}
                {isExpanded && (
                  <div className="bg-gray-950/70 border-t border-gray-800 p-5 space-y-3">
                    <div className="flex items-center gap-1.5 text-xs text-blue-400 font-semibold">
                      <Sparkles className="w-3.5 h-3.5" />
                      AI Model Suggested Answer
                    </div>
                    <p className="text-xs text-gray-300 leading-relaxed bg-gray-900 border border-gray-800/60 p-4 rounded-xl">
                      {q.aiAnswer}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

      </div>
    </DashboardLayout>
  );
};

export default InterviewDetail;
