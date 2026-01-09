import React, { useState, useEffect, useRef } from 'react';
import { Timer, AlertTriangle, ChevronRight, Activity, Eye, FileText, CheckCircle2, UploadCloud, Server, BrainCircuit, UserCheck, LayoutDashboard, LogOut, VideoOff, Check, Loader2, Sparkles } from 'lucide-react';
import { startSession, endSession, InterviewSession } from '../services/supabase';
import { useInterviewRecording } from '../hooks/useInterviewRecording';
import { uploadAudio, requestTranscription, fetchTranscriptStatus } from '../services/assemblyai';
import { generateInterviewAnalysis } from '../services/gemini';
import { Button } from './Button';

const QUESTIONS = [
  "Tell us about a time you had to learn a new technology quickly. How did you approach it?",
  "Describe a situation where you disagreed with a team member. How did you resolve it?",
  "Explain the difference between a process and a thread to a non-technical person.",
  "What is your greatest professional strength and how does it apply to this role?",
  "Where do you see yourself in five years?"
];

interface InterviewRoomProps {
  session: InterviewSession;
  questions: string[];
}

type PostInterviewStep = 'idle' | 'uploading' | 'processing' | 'analysis' | 'done';

export const InterviewRoom: React.FC<InterviewRoomProps> = ({ session, questions: activeQuestions }) => {
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120); // 2 minutes
  const [warnings, setWarnings] = useState<{ timestamp: string, message: string }[]>([]);
  /* const [transcript, setTranscript] = useState<string[]>([]); Replaced by hook below */
  // const [cameraError, setCameraError] = useState(false); // Replaced by recordingError from hook

  // Recording Hook
  const { startRecording, stopAndUpload, uploadProgress, uploading: isUploadingVideo, error: recordingError } = useInterviewRecording();
  const videoRef = useRef<HTMLVideoElement>(null);

  // Post-Interview State
  const [postInterviewStep, setPostInterviewStep] = useState<PostInterviewStep>('idle');
  // const [uploadProgress, setUploadProgress] = useState(0); // Now from hook

  // Helper to add warnings (defined before usage)
  const addWarning = (message: string) => {
    const timestamp = new Date().toLocaleTimeString([], { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
    setWarnings(prev => [{ timestamp, message }, ...prev]);
  };

  // Initialize Camera and Start Recording on Mount
  useEffect(() => {
    const init = async () => {
      try {
        const stream = await startRecording();
        if (videoRef.current && stream) {
          videoRef.current.srcObject = stream;
        }
        await startSession(session.session_id);
      } catch (err) {
        console.error("Error starting recording or session:", err);
        addWarning("Failed to start recording or session. Please check camera/mic permissions.");
      }
    };
    init();
  }, []); // Run once on mount

  // Timer Logic
  useEffect(() => {
    if (postInterviewStep !== 'idle') return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleNextQuestion();
          return 120;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentQuestionIdx, postInterviewStep]);

  // Tab Switch Detection
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && postInterviewStep === 'idle') {
        addWarning("Tab switch detected. Focus lost.");
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [postInterviewStep]);

  // Handle Transcript Lifecycle removed.
  // We can add it back if we want background transcription, but focusing on Video.


  // Post Interview Sequence Logic
  useEffect(() => {
    if (postInterviewStep === 'uploading' && !isUploadingVideo) {
      // Transition logic is handled in the main async function now.
      // Only keeping this for fallback visual consistency if needed, 
      // but strictly the async flow drives the state.
    }
  }, [postInterviewStep, isUploadingVideo]);

  /* Polling interval reference for cleanup */
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    }
  }, []);

  const handleNextQuestion = async () => {
    if (currentQuestionIdx < activeQuestions.length - 1) {
      setCurrentQuestionIdx(prev => prev + 1);
      setTimeLeft(120);
    } else {
      setPostInterviewStep('uploading');

      try {
        // 1. Stop Recording & Upload Video
        const { url, blob } = await stopAndUpload();

        if (!url || !blob) {
          throw new Error("Video Upload Failed");
        }

        // 2. Upload Audio for Transcription
        setPostInterviewStep('processing'); // "Processing" = Transcribing
        const audioUrl = await uploadAudio(blob);
        const transcriptId = await requestTranscription(audioUrl);

        // Poll for Transcript
        const checkTranscript = async () => {
          try {
            const statusData = await fetchTranscriptStatus(transcriptId);
            if (statusData.status === 'completed') {
              if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);

              // 3. AI Analysis
              setPostInterviewStep('analysis');
              const analysis = await generateInterviewAnalysis(statusData.text, session.job_role);

              // 4. Save Everything
              await endSession(session.session_id, url, statusData, analysis);
              setPostInterviewStep('done');
            } else if (statusData.status === 'error') {
              throw new Error("Transcription Failed");
            }
          } catch (err) {
            console.error("Polling Error:", err);
            addWarning("Analysis failed, but video is saved.");
            await endSession(session.session_id, url, { error: "Transcription Failed" });
            setPostInterviewStep('done');
          }
        };

        // Start Polling every 2s
        pollIntervalRef.current = setInterval(checkTranscript, 2000);

      } catch (err) {
        console.error("Interview Finalization Error:", err);
        addWarning("System Error during finalization.");
        setPostInterviewStep('done'); // Fallback to done
      }
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // --- Unified Post Interview Card ---
  if (postInterviewStep !== 'idle') {
    const isDone = postInterviewStep === 'done';

    return (
      <div className="w-full h-screen flex items-center justify-center p-6 bg-black relative overflow-hidden">
        {/* Deep Background Layers */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-900/40 via-black to-black z-0 pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:32px_32px] z-0 pointer-events-none" />

        <div className="relative z-10 w-full max-w-xl bg-zinc-900/20 backdrop-blur-2xl border border-white/5 rounded-[2rem] p-10 shadow-[0_0_80px_-20px_rgba(0,0,0,0.8)] flex flex-col items-center animate-in fade-in zoom-in-95 duration-700">

          {/* Header Icon */}
          <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-8 transition-all duration-700 shadow-2xl ${isDone
            ? 'bg-green-500/10 border border-green-500/30 text-green-500 shadow-green-900/20'
            : 'bg-blue-500/10 border border-blue-500/30 text-blue-500 shadow-blue-900/20'
            }`}>
            {isDone ? (
              <Check className="w-10 h-10 animate-in zoom-in duration-500" />
            ) : (
              <Loader2 className="w-10 h-10 animate-spin" />
            )}
          </div>

          {/* Title & Description */}
          <div className="text-center mb-12 space-y-3">
            <h2 className="text-3xl font-bold text-white tracking-tight">
              {isDone ? `Thank you, ${session.candidate_name || session.temp_user_id}!` : 'Finalizing Session'}
            </h2>
            <p className="text-zinc-400 max-w-xs mx-auto text-sm leading-relaxed">
              {isDone
                ? "Your interview has been successfully submitted and is now being processed."
                : "Securely encrypting and uploading your session data. Please wait."}
            </p>
          </div>

          {/* Timeline */}
          <div className="w-full max-w-sm pl-4 relative">
            {[
              { id: 'uploading', label: "Video Upload", desc: "Encrypted & stored", icon: UploadCloud },
              // Removed extra steps as we only do upload now, analysis is background later.
              { id: 'done', label: "HR Review", desc: "Pending decision", icon: UserCheck },
            ].map((step, idx, arr) => {
              const isActive = postInterviewStep === step.id;
              // Simple status check
              const isCompleted = (step.id === 'uploading' && postInterviewStep !== 'uploading') || (step.id === 'done' && postInterviewStep === 'done');

              return (
                <div key={idx} className="relative flex gap-6 pb-10 last:pb-0 group">
                  {/* Connector Line */}
                  {idx !== arr.length - 1 && (
                    <div className={`absolute left-[1.5rem] top-12 bottom-0 w-[2px] -ml-[1px] transition-all duration-700
                        ${isCompleted ? 'bg-green-500' : 'bg-zinc-800/50'}`} />
                  )}

                  {/* Icon */}
                  <div className={`relative z-10 w-12 h-12 rounded-2xl flex items-center justify-center border transition-all duration-500 ${isCompleted
                    ? 'bg-green-500 text-black border-green-500 shadow-[0_0_20px_-5px_rgba(34,197,94,0.6)]'
                    : isActive
                      ? 'bg-zinc-900 border-blue-500/50 text-blue-500 shadow-[0_0_20px_-5px_rgba(59,130,246,0.4)]'
                      : 'bg-zinc-900/50 border-white/5 text-zinc-600'
                    }`}>
                    <step.icon className={`w-6 h-6 ${isActive && step.id === 'uploading' ? 'animate-pulse' : ''}`} strokeWidth={1.5} />
                  </div>
                  {/* Text */}
                  <div className="flex flex-col pt-1">
                    <h4 className={`text-base font-semibold ${isCompleted ? 'text-green-400' : isActive ? 'text-white' : 'text-zinc-500'}`}>{step.label}</h4>
                    {isActive && step.id === 'uploading' && (
                      <span className="text-xs font-mono text-blue-400 bg-blue-400/10 px-1.5 py-0.5 rounded block mt-1 w-fit">{uploadProgress}%</span>
                    )}
                    <p className="text-xs text-zinc-500 mt-0.5">{step.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Actions Footer */}
          <div className={`mt-12 flex gap-4 w-full max-w-sm transition-all duration-700 ${isDone ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
            <Button variant="secondary" onClick={() => window.location.reload()} className="flex-1 bg-white/5 hover:bg-white/10 border-white/5 text-zinc-300 hover:text-white backdrop-blur-sm h-12">
              <LogOut className="w-4 h-4 mr-2" />
              Login
            </Button>
            <Button onClick={() => window.location.reload()} className="flex-1 h-12 bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-900/20 border-0">
              <LayoutDashboard className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // --- Main Interview UI ---

  return (
    <div className="w-full h-screen max-h-screen p-4 md:p-6 grid grid-cols-1 md:grid-cols-12 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] md:grid-rows-[2fr_1fr] gap-4 md:gap-6 max-w-[1800px] mx-auto">

      {/* 1. Camera Field (Top Left) */}
      <div className="md:col-span-5 relative bg-zinc-900/50 backdrop-blur-sm border-2 border-zinc-800 rounded-xl shadow-lg overflow-hidden">
        <div className="absolute top-4 left-4 z-10 px-3 py-1 bg-black/60 rounded-full border border-white/10 flex items-center gap-2 backdrop-blur-md">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
          <span className="text-xs font-medium text-white tracking-wide">REC</span>
        </div>

        {recordingError ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500">
            <VideoOff className="w-12 h-12 mb-2 opacity-50" />
            <span className="text-sm">Video Feed Unavailable</span>
          </div>
        ) : (
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover transform scale-x-[-1]"
          />
        )}

        <div className="absolute bottom-4 left-4 right-4 flex justify-center">
          <div className="text-xs text-zinc-400 bg-black/80 border border-zinc-800 py-1.5 px-4 rounded-full backdrop-blur-md flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${recordingError ? 'bg-orange-500' : 'bg-red-500 animate-pulse'}`}></div>
            {recordingError ? 'Recording Error' : 'Recording In Progress'} • {session.candidate_name || session.temp_user_id}
          </div>
        </div>
      </div>

      {/* 2. Question Area (Top Right) */}
      <div className="md:col-span-7 bg-zinc-900/50 backdrop-blur-sm border-2 border-zinc-800 rounded-xl p-8 flex flex-col justify-between shadow-lg relative overflow-hidden">
        {/* Top Bar */}
        <div className="flex justify-between items-start mb-6">
          <div className="space-y-1">
            <span className="text-xs font-bold text-blue-500 tracking-widest uppercase">Question {currentQuestionIdx + 1} of {activeQuestions.length}</span>
            <div className="flex gap-1.5 mt-2">
              {activeQuestions.map((_, idx) => (
                <div key={idx} className={`h-1.5 w-8 rounded-full transition-colors duration-300 ${idx <= currentQuestionIdx ? 'bg-blue-600' : 'bg-zinc-800'}`} />
              ))}
            </div>
          </div>

          <div className={`flex items-center gap-2 px-4 py-2 rounded-lg border font-mono text-lg font-medium transition-colors ${timeLeft < 30 ? 'bg-red-500/10 border-red-500/30 text-red-400 animate-pulse' : 'bg-zinc-800/50 border-zinc-700 text-zinc-100'}`}>
            <Timer className="w-5 h-5" />
            <span>{formatTime(timeLeft)}</span>
          </div>
        </div>

        {/* Question Text */}
        <div className="flex-grow flex items-center">
          <h2 className="text-2xl md:text-3xl font-light leading-tight text-white">
            {activeQuestions[currentQuestionIdx]}
          </h2>
        </div>

        {/* Action Bar */}
        <div className="flex justify-end mt-6 pt-6 border-t border-zinc-800/50">
          <Button
            onClick={handleNextQuestion}
            className="w-auto px-8 bg-white text-black hover:bg-zinc-200 hover:shadow-lg border-none"
          >
            {currentQuestionIdx === activeQuestions.length - 1 ? "Finish Interview" : "Next Question"}
            <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>

      {/* 3. Real-time AI Alerts (Bottom Full Width) */}
      <div className="md:col-span-12 bg-zinc-900/50 backdrop-blur-sm border-2 border-zinc-800 rounded-xl p-4 flex flex-col shadow-lg overflow-hidden">
        <div className="flex items-center gap-2 mb-3 pb-3 border-b border-zinc-800/50">
          <Activity className="w-4 h-4 text-blue-500" />
          <h3 className="text-sm font-semibold text-zinc-300 uppercase tracking-wide">System Monitor</h3>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
          {warnings.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-zinc-600 space-y-2 opacity-50">
              <Eye className="w-8 h-8" />
              <p className="text-xs">System secure. No anomalies detected.</p>
            </div>
          ) : (
            warnings.map((warn, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-red-500/5 border border-red-500/20 text-red-400 text-xs animate-in slide-in-from-left-2 duration-300">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-mono opacity-75 block text-[10px] mb-0.5">{warn.timestamp}</span>
                  <p className="font-medium">{warn.message}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};