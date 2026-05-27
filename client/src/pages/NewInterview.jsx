import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import { generateInterview } from "../services/interviewService";
import toast from "react-hot-toast";
import { 
  Sparkles, 
  BrainCircuit, 
  ChevronRight, 
  Cpu, 
  Settings, 
  Database, 
  Terminal, 
  CheckCircle,
  X
} from "lucide-react";

const ROLE_SUGGESTIONS = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Mobile Developer",
  "DevOps Engineer",
  "Data Scientist",
  "System Architect"
];

const TECH_SUGGESTIONS = [
  "React", "Node.js", "JavaScript", "TypeScript", "Python", 
  "Docker", "AWS", "SQL", "MongoDB", "Express.js", "Go", 
  "Next.js", "CSS", "Tailwind CSS", "Redux", "PostgreSQL"
];

const STEPS = [
  { label: "Initiating Gemini AI Provider Connection", icon: Cpu },
  { label: "Analyzing job description & tech stack parameters", icon: Settings },
  { label: "Formulating custom real-world scenario questions", icon: Terminal },
  { label: "Generating detailed, authoritative model answers", icon: BrainCircuit },
  { label: "Saving secure session to interview workspace", icon: Database }
];

const NewInterview = () => {
  const navigate = useNavigate();
  
  // Form State
  const [role, setRole] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [techStack, setTechStack] = useState([]);
  const [type, setType] = useState("technical");
  const [techInput, setTechInput] = useState("");
  const [questionCount, setQuestionCount] = useState(8);

  // Loading & Pipeline State
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  // Dynamic status text update during loading
  useEffect(() => {
    let interval;
    if (isGenerating) {
      interval = setInterval(() => {
        setCurrentStep((prev) => {
          if (prev < STEPS.length - 1) {
            return prev + 1;
          }
          return prev;
        });
      }, 2500); // Shift state every 2.5 seconds to make it engaging
    } else {
      setCurrentStep(0);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  // Tech Stack Handlers
  const handleAddTech = (tech) => {
    const trimmed = tech.trim();
    if (!trimmed) return;
    if (techStack.some(t => t.toLowerCase() === trimmed.toLowerCase())) {
      toast.error(`${trimmed} is already in the list`);
      return;
    }
    if (techStack.length >= 15) {
      toast.error("Maximum 15 technologies allowed");
      return;
    }
    setTechStack([...techStack, trimmed]);
    setTechInput("");
  };

  const handleRemoveTech = (index) => {
    setTechStack(techStack.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      handleAddTech(techInput);
    }
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!role.trim()) {
      toast.error("Please enter or select a target role");
      return;
    }
    if (type !== "behavioral" && techStack.length === 0) {
      toast.error("Please add at least one technology to your tech stack");
      return;
    }

    setIsGenerating(true);
    setCurrentStep(0);

    try {
      const interview = await generateInterview({
        role: role.trim(),
        difficulty,
        techStack: type === "behavioral" ? [] : techStack,
        type,
        questionCount
      });

      toast.success("Interview workspace generated successfully!");
      // Redirect to the detail page
      navigate(`/interviews/${interview._id}`);
    } catch (error) {
      const errorMsg = error.response?.data?.message || "Generation failed. Please try again.";
      toast.error(errorMsg);
      setIsGenerating(false);
    }
  };

  if (isGenerating) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[70vh] text-center max-w-xl mx-auto px-4">
          <div className="relative mb-8">
            <div className="absolute inset-0 bg-brand-500/20 blur-3xl rounded-full animate-pulse" />
            <div className="relative w-20 h-20 rounded-2xl bg-gray-900 border border-brand-500/30 flex items-center justify-center">
              <Sparkles className="w-10 h-10 text-brand-400 animate-pulse" />
            </div>
          </div>

          <h2 className="text-2xl font-bold text-white mb-2">Generating Interview Workspace</h2>
          <p className="text-gray-400 text-sm mb-10">
            Our AI engine is building custom questions tailored precisely to your profile. This will take a few moments.
          </p>

          <div className="w-full bg-gray-900/50 border border-gray-800 rounded-2xl p-6 text-left space-y-5">
            {STEPS.map((step, idx) => {
              const StepIcon = step.icon;
              const isCompleted = idx < currentStep;
              const isActive = idx === currentStep;
              
              return (
                <div key={idx} className="flex items-center gap-4 transition-all duration-300">
                  <div className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all ${
                    isCompleted 
                      ? "bg-green-950/50 border-green-500/50 text-green-400" 
                      : isActive 
                        ? "bg-brand-950/50 border-brand-500 text-brand-400 animate-pulse scale-105" 
                        : "bg-gray-950/50 border-gray-800 text-gray-600"
                  }`}>
                    {isCompleted ? <CheckCircle className="w-4 h-4" /> : <StepIcon className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className={`text-sm font-medium truncate ${
                      isCompleted 
                        ? "text-gray-400 line-through decoration-gray-700/50" 
                        : isActive 
                          ? "text-brand-400" 
                          : "text-gray-600"
                    }`}>
                      {step.label}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Loader bar */}
          <div className="w-full bg-gray-900 border border-gray-800 rounded-full h-2 mt-8 overflow-hidden">
            <div 
              className="bg-brand-500 h-full rounded-full transition-all duration-1000 ease-out" 
              style={{ width: `${((currentStep + 1) / STEPS.length) * 100}%` }}
            />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <BrainCircuit className="w-7 h-7 text-brand-400" />
            Create AI Interview Session
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Configure your mock interview. Gemini AI will customize a dynamic list of interview questions with optimal grading guides.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Section 1: Role Configuration */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
              1. What position are you interviewing for?
            </h2>
            <div>
              <label htmlFor="role-input" className="block text-xs text-gray-400 mb-2">Target Role</label>
              <input
                id="role-input"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Senior React Developer"
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-brand-500 transition"
              />
            </div>

            {/* Role suggestions */}
            <div className="flex flex-wrap gap-2 pt-2">
              {ROLE_SUGGESTIONS.map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => setRole(sug)}
                  className={`text-xs px-3 py-1.5 rounded-lg border transition ${
                    role.toLowerCase() === sug.toLowerCase()
                      ? "bg-brand-600/20 border-brand-500 text-brand-400"
                      : "bg-gray-950 border-gray-800 text-gray-400 hover:text-white hover:border-gray-700"
                  }`}
                >
                  {sug}
                </button>
              ))}
            </div>
          </div>

          {/* Section 2: Interview Parameters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Difficulty Cards */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
              <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
                2. Select Difficulty
              </h2>
              <div className="grid grid-cols-3 gap-3">
                {["easy", "medium", "hard"].map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficulty(diff)}
                    className={`flex flex-col items-center justify-center p-4 rounded-xl border capitalize transition ${
                      difficulty === diff
                        ? "bg-brand-600/10 border-brand-500 text-white font-medium"
                        : "bg-gray-950 border-gray-800 text-gray-400 hover:text-white hover:border-gray-700"
                    }`}
                  >
                    <span className="text-sm">{diff}</span>
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 leading-relaxed">
                {difficulty === "easy" && "Fundamentals, syntax, basic patterns. Ideal for entry-level / junior devs."}
                {difficulty === "medium" && "Applied knowledge, common frameworks, core architecture. Best for 2-4 years experience."}
                {difficulty === "hard" && "Deep internals, system design, performance optimizations, trade-offs. Senior/Lead level."}
              </p>
            </div>

            {/* Interview Type Cards */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
              <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
                3. Choose Interview Type
              </h2>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: "technical", label: "Technical" },
                  { value: "behavioral", label: "Behavioral" },
                  { value: "mixed", label: "Mixed" }
                ].map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setType(t.value)}
                    className={`flex flex-col items-center justify-center p-4 rounded-xl border transition ${
                      type === t.value
                        ? "bg-brand-600/10 border-brand-500 text-white font-medium"
                        : "bg-gray-950 border-gray-800 text-gray-400 hover:text-white hover:border-gray-700"
                    }`}
                  >
                    <span className="text-sm">{t.label}</span>
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 leading-relaxed">
                {type === "technical" && "Strict technical questions targeting design, algorithms, coding structures, and frameworks."}
                {type === "behavioral" && "Soft skills, problem-solving methodologies, STAR format situational queries."}
                {type === "mixed" && "Standard realistic screen: 60% technology-focused + 40% workplace behavioral scenarios."}
              </p>
            </div>

          </div>

          {/* Section 3: Tech Stack Configuration (Skip for purely behavioral) */}
          {type !== "behavioral" && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
              <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
                4. Select Tech Stack (Required)
              </h2>

              {/* Tag Input */}
              <div className="space-y-3">
                <label htmlFor="tech-input" className="block text-xs text-gray-400">Add Technologies</label>
                <div className="flex gap-2">
                  <input
                    id="tech-input"
                    type="text"
                    value={techInput}
                    onChange={(e) => setTechInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type technology (React, Node.js, SQL) and press Enter"
                    className="flex-1 bg-gray-950 border border-gray-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-brand-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddTech(techInput)}
                    className="bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 rounded-xl font-medium transition"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Selected tags */}
              {techStack.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {techStack.map((tech, index) => (
                    <span 
                      key={index} 
                      className="flex items-center gap-1.5 text-xs bg-gray-950 border border-gray-800 text-white px-3 py-1.5 rounded-full"
                    >
                      {tech}
                      <button 
                        type="button" 
                        onClick={() => handleRemoveTech(index)}
                        className="text-gray-500 hover:text-red-400 transition"
                        aria-label={`Remove ${tech}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Tech suggestions */}
              <div className="space-y-2 pt-2">
                <p className="text-xs text-gray-500">Popular Tech Stack Suggestions:</p>
                <div className="flex flex-wrap gap-2">
                  {TECH_SUGGESTIONS.map((tech) => (
                    <button
                      key={tech}
                      type="button"
                      onClick={() => handleAddTech(tech)}
                      className="text-xs bg-gray-950/40 border border-gray-800 text-gray-400 hover:text-white hover:border-gray-700 px-2.5 py-1 rounded-md transition"
                    >
                      + {tech}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Section 4: Question count & Submit */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <label htmlFor="count-select" className="text-sm font-semibold text-gray-300 block">Question count</label>
              <p className="text-xs text-gray-500">Number of custom questions generated for this session</p>
            </div>
            <div className="flex items-center gap-4">
              <select
                id="count-select"
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="bg-gray-950 border border-gray-800 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-brand-500 transition cursor-pointer"
              >
                <option value={5}>5 Questions</option>
                <option value={8}>8 Questions (Recommended)</option>
                <option value={10}>10 Questions</option>
                <option value={12}>12 Questions</option>
              </select>

              <button
                type="submit"
                className="flex items-center gap-2 bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-700 hover:to-brand-800 text-white text-sm px-6 py-3 rounded-xl font-semibold shadow-lg shadow-brand-500/10 hover:shadow-brand-500/20 transition duration-300"
              >
                Assemble with AI
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </form>
      </div>
    </DashboardLayout>
  );
};

export default NewInterview;
