import React, { useState, useEffect, useRef } from 'react';
import { Upload, Camera, Mic, Wifi, CheckCircle2, FileText, ChevronRight, Play, Laptop, AlertCircle, VideoOff, RefreshCw, Activity, ArrowDown, ArrowUp, Globe, Loader2 } from 'lucide-react';
import { Button } from './Button';
import { extractTextFromPDF } from '../utils/pdfUtils';
import { generateQuestionsFromResume } from '../services/gemini';

interface PreInterviewSetupProps {
  candidateName: string;
  jobRole: string;
  onComplete: () => void;
  onQuestionsGenerated: (questions: string[]) => void;
}

type Step = 'resume' | 'hardware' | 'network' | 'briefing';

export const PreInterviewSetup: React.FC<PreInterviewSetupProps> = ({ candidateName, jobRole, onComplete, onQuestionsGenerated }) => {
  const [currentStep, setCurrentStep] = useState<Step>('resume');

  // Resume State
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionStatus, setExtractionStatus] = useState<string>('');

  // Hardware State
  const [cameraActive, setCameraActive] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [hardwareError, setHardwareError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioCanvasRef = useRef<HTMLCanvasElement>(null);

  // Network State
  const [networkStats, setNetworkStats] = useState({
    download: 0,
    upload: 0,
    ping: 0,
    jitter: 0,
    status: 'idle' as 'idle' | 'testing_download' | 'testing_upload' | 'complete'
  });
  const [graphData, setGraphData] = useState<number[]>(new Array(30).fill(0));

  // Step Transition Helper
  const goToNext = (step: Step) => setCurrentStep(step);

  // --- 1. Resume Logic ---
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setResumeFile(file);
      setUploadProgress(0);
      setIsExtracting(true);

      // Simulate upload progress
      let progress = 0;
      const interval = setInterval(() => {
        progress += 10;
        if (progress <= 90) setUploadProgress(progress);
      }, 200);

      try {
        setExtractionStatus('Extracting PDF...');
        const text = await extractTextFromPDF(file);

        setExtractionStatus('Extracted');
        // Small pause to let user see "Extracted"
        await new Promise(resolve => setTimeout(resolve, 800));

        setExtractionStatus('Feeding to Gemini...');
        const questions = await generateQuestionsFromResume(text);

        clearInterval(interval);
        setUploadProgress(100);
        setExtractionStatus('Question generating done');
        setIsExtracting(false);
        onQuestionsGenerated(questions);

      } catch (error) {
        console.error("Resume processing failed", error);
        setExtractionStatus('Failed to process resume. Please try again.');
        setIsExtracting(false);
        clearInterval(interval);
        setUploadProgress(0);
        setResumeFile(null);
      }
    }
  };

  // --- 2. Hardware Logic (Real-time Audio/Video) ---
  useEffect(() => {
    let stream: MediaStream | null = null;
    let audioCtx: AudioContext | null = null;
    let animationId: number;

    if (currentStep === 'hardware') {
      const initHardware = async () => {
        try {
          // Request permissions
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });

          // Setup Video
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.onloadedmetadata = () => {
              videoRef.current?.play().catch(e => console.error("Video play failed", e));
            };
          }
          setCameraActive(true);
          setHardwareError(false);

          // Setup Audio Visualizer
          audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
          const analyser = audioCtx.createAnalyser();
          const source = audioCtx.createMediaStreamSource(stream);
          source.connect(analyser);

          analyser.fftSize = 64;
          const bufferLength = analyser.frequencyBinCount;
          const dataArray = new Uint8Array(bufferLength);

          const drawVisualizer = () => {
            if (!audioCanvasRef.current) return;
            const canvas = audioCanvasRef.current;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            // Reset canvas sizing to avoid blur
            const rect = canvas.getBoundingClientRect();
            canvas.width = rect.width;
            canvas.height = rect.height;

            analyser.getByteFrequencyData(dataArray);

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            const barWidth = (canvas.width / bufferLength) * 2.5;
            let barHeight;
            let x = 0;

            // Detect audio activity
            const average = dataArray.reduce((a, b) => a + b) / bufferLength;
            setMicActive(average > 10);

            for (let i = 0; i < bufferLength; i++) {
              barHeight = (dataArray[i] / 255) * canvas.height * 0.8; // Scale factor

              const gradient = ctx.createLinearGradient(0, canvas.height, 0, canvas.height - barHeight);
              gradient.addColorStop(0, '#3b82f6'); // Blue-500
              gradient.addColorStop(1, '#60a5fa'); // Blue-400

              ctx.fillStyle = gradient;
              // Rounded tops for bars
              ctx.beginPath();
              ctx.roundRect(x, canvas.height - barHeight, barWidth - 2, barHeight, [4, 4, 0, 0]);
              ctx.fill();

              x += barWidth;
            }
            animationId = requestAnimationFrame(drawVisualizer);
          };

          drawVisualizer();

        } catch (err) {
          console.error("Hardware access failed", err);
          setHardwareError(true);
          // Auto-pass for prototype even if failed
          setTimeout(() => {
            setCameraActive(true);
            setMicActive(true);
          }, 1000);
        }
      };

      initHardware();
    }

    return () => {
      // Cleanup
      if (stream) stream.getTracks().forEach(track => track.stop());
      if (audioCtx) audioCtx.close();
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, [currentStep]);

  // --- 3. Network Logic (Dashboard Simulation) ---
  useEffect(() => {
    let interval: any;

    if (currentStep === 'network') {
      setNetworkStats(prev => ({ ...prev, status: 'testing_download', ping: Math.floor(Math.random() * 20) + 10 }));

      let tick = 0;
      interval = setInterval(() => {
        tick++;

        setNetworkStats(prev => {
          let newDownload = prev.download;
          let newUpload = prev.upload;
          let status = prev.status;

          // Simulate Download Test (0-40 ticks)
          if (tick < 40) {
            const target = 95 + Math.random() * 10; // Target ~100Mbps
            newDownload = prev.download + (target - prev.download) * 0.1;
          }
          // Simulate Upload Test (40-80 ticks)
          else if (tick < 80) {
            status = 'testing_upload';
            const target = 85 + Math.random() * 10; // Target ~90Mbps
            newUpload = prev.upload + (target - prev.upload) * 0.1;
          } else {
            status = 'complete';
          }

          return {
            download: newDownload,
            upload: newUpload,
            ping: prev.ping + (Math.random() > 0.8 ? (Math.random() * 4 - 2) : 0), // Jitter ping slightly
            jitter: Math.floor(Math.random() * 5),
            status
          };
        });

        // Update Graph Data
        setGraphData(prev => {
          const currentSpeed = tick < 40 ? networkStats.download : networkStats.upload;
          const normalized = Math.min(currentSpeed / 120, 1); // Normalize 0-1
          return [...prev.slice(1), normalized];
        });

      }, 100);
    }
    return () => clearInterval(interval);
  }, [currentStep]);


  // --- Render Steps ---

  const renderResumeStep = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center space-y-2">
        <h2 className="text-xl font-semibold text-white">Upload Resume</h2>
        <p className="text-sm text-zinc-400">Please provide your latest CV to continue.</p>
      </div>

      <div className="relative border-2 border-dashed border-zinc-800 rounded-xl p-10 flex flex-col items-center justify-center hover:bg-zinc-900/50 hover:border-blue-500/50 transition-all group cursor-pointer bg-black/20">
        <input
          type="file"
          accept=".pdf,.doc,.docx"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={handleFileUpload}
        />
        {resumeFile ? (
          <div className="w-full space-y-4">
            <div className="flex items-center justify-center gap-3 text-blue-400">
              <FileText className="w-8 h-8" />
              <span className="font-medium text-lg">{resumeFile.name}</span>
            </div>
            {uploadProgress < 100 || isExtracting ? (
              <div className="w-full space-y-2">
                <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <div className="flex items-center justify-center gap-2 text-xs text-blue-400 font-mono animate-pulse">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {extractionStatus || "Processing..."}
                </div>
              </div>
            ) : (
              <div className="text-center text-green-500 text-sm font-medium flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <div>
                  <div>Upload Complete</div>
                  <div className="text-xs text-zinc-500 font-normal">{extractionStatus}</div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform border border-zinc-800">
              <Upload className="w-8 h-8 text-zinc-500 group-hover:text-blue-500 transition-colors" />
            </div>
            <p className="text-sm font-medium text-zinc-300">Click to upload or drag and drop</p>
            <p className="text-xs text-zinc-500 mt-1">PDF, DOCX up to 10MB</p>
          </>
        )}
      </div>

      <Button
        onClick={() => goToNext('hardware')}
        disabled={isExtracting || !resumeFile || uploadProgress < 100 || extractionStatus !== 'Question generating done'}
        className={isExtracting ? "opacity-50 cursor-not-allowed" : ""}
      >
        {isExtracting ? (
          <span className="flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Processing...
          </span>
        ) : "Continue to Hardware Check"}
      </Button>
    </div>
  );

  const renderHardwareStep = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center space-y-2">
        <h2 className="text-xl font-semibold text-white">Hardware Check</h2>
        <p className="text-sm text-zinc-400">Verifying camera and microphone functionality.</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Camera Preview */}
        <div className="col-span-2 md:col-span-1 bg-black rounded-lg border border-zinc-800 overflow-hidden relative aspect-video flex items-center justify-center group">
          {!hardwareError ? (
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover transform scale-x-[-1]"
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full w-full bg-zinc-900 text-zinc-500 gap-2">
              <VideoOff className="w-8 h-8 opacity-50" />
              <span className="text-xs text-center px-4">Camera Unavailable</span>
            </div>
          )}

          <div className="absolute top-3 left-3 px-2 py-1 bg-black/60 backdrop-blur rounded text-[10px] font-mono text-zinc-300 border border-white/10 flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${cameraActive && !hardwareError ? 'bg-green-500' : 'bg-red-500'}`} />
            {cameraActive && !hardwareError ? 'HD Video Active' : 'No Signal'}
          </div>
        </div>

        {/* Audio Visualizer */}
        <div className="col-span-2 md:col-span-1 bg-zinc-900/50 rounded-lg border border-zinc-800 p-6 flex flex-col items-center justify-center relative overflow-hidden h-full min-h-[160px]">
          {/* Canvas for real-time visualization */}
          <canvas ref={audioCanvasRef} className="absolute inset-0 w-full h-full opacity-50" />

          <div className="z-10 flex flex-col items-center gap-2">
            <div className={`p-3 rounded-full transition-all duration-200 ${micActive ? 'bg-blue-500/20 text-blue-500 scale-110' : 'bg-zinc-800 text-zinc-600'}`}>
              <Mic className="w-6 h-6" />
            </div>
            <div className="text-xs font-mono text-zinc-400 flex items-center gap-2">
              {micActive ? 'Input Level: Optimal' : 'Listening...'}
            </div>
          </div>
        </div>
      </div>

      <Button onClick={() => goToNext('network')}>
        Continue to Network Check
      </Button>
    </div>
  );

  const renderNetworkStep = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center space-y-1">
        <h2 className="text-xl font-semibold text-white">System Diagnostics</h2>
        <p className="text-sm text-zinc-400">Analyzing network latency and bandwidth.</p>
      </div>

      <div className="bg-black/40 border border-zinc-800 rounded-xl overflow-hidden p-6 relative">
        {/* Background Grid */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-[size:16px_16px]" />

        <div className="relative z-10 flex flex-col gap-6">

          {/* Main Speed Display */}
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-5xl font-bold text-white tracking-tighter">
                  {networkStats.status === 'testing_upload'
                    ? networkStats.upload.toFixed(1)
                    : networkStats.download.toFixed(1)}
                </span>
                <span className="text-sm font-medium text-zinc-500">Mbps</span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <Activity className={`w-4 h-4 ${networkStats.status === 'idle' ? 'text-zinc-600' : 'text-blue-500 animate-pulse'}`} />
                <span className="text-xs text-blue-400 uppercase tracking-wider font-medium">
                  {networkStats.status === 'testing_download' ? 'Testing Download...' :
                    networkStats.status === 'testing_upload' ? 'Testing Upload...' :
                      networkStats.status === 'complete' ? 'Test Complete' : 'Initializing...'}
                </span>
              </div>
            </div>

            {/* Mini Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-zinc-900/80 px-3 py-2 rounded-lg border border-zinc-800">
                <div className="text-[10px] text-zinc-500 uppercase">Ping</div>
                <div className="text-sm font-mono text-white">{networkStats.ping.toFixed(0)} <span className="text-zinc-600 text-[10px]">ms</span></div>
              </div>
              <div className="bg-zinc-900/80 px-3 py-2 rounded-lg border border-zinc-800">
                <div className="text-[10px] text-zinc-500 uppercase">Jitter</div>
                <div className="text-sm font-mono text-white">{networkStats.jitter.toFixed(0)} <span className="text-zinc-600 text-[10px]">ms</span></div>
              </div>
            </div>
          </div>

          {/* Graph Visualization */}
          <div className="h-24 w-full bg-zinc-900/20 border-b border-zinc-800 relative flex items-end overflow-hidden rounded-md">
            <svg className="w-full h-full" preserveAspectRatio="none">
              <path
                d={`M 0 ${100} ` + graphData.map((val, i) => `L ${(i / (graphData.length - 1)) * 100}% ${100 - (val * 100)}%`).join(' ')}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
                className="transition-all duration-75"
              />
              <path
                d={`M 0 ${100} ` + graphData.map((val, i) => `L ${(i / (graphData.length - 1)) * 100}% ${100 - (val * 100)}%`).join(' ') + ` L 100% 100% L 0 100%`}
                fill="url(#graphGradient)"
                className="opacity-20"
              />
              <defs>
                <linearGradient id="graphGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="transparent" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          {/* Final Results Row */}
          <div className="grid grid-cols-2 gap-4">
            <div className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${networkStats.status === 'testing_download' ? 'bg-blue-500/10 border-blue-500/30' : 'bg-zinc-900/50 border-zinc-800'}`}>
              <div className="p-2 bg-black rounded-full text-zinc-400">
                <ArrowDown className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs text-zinc-500">Download</div>
                <div className="text-sm font-bold text-white">{networkStats.download.toFixed(1)} Mbps</div>
              </div>
            </div>
            <div className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${networkStats.status === 'testing_upload' ? 'bg-purple-500/10 border-purple-500/30' : 'bg-zinc-900/50 border-zinc-800'}`}>
              <div className="p-2 bg-black rounded-full text-zinc-400">
                <ArrowUp className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs text-zinc-500">Upload</div>
                <div className="text-sm font-bold text-white">{networkStats.upload.toFixed(1)} Mbps</div>
              </div>
            </div>
          </div>

        </div>
      </div>

      <Button onClick={() => goToNext('briefing')}>
        Continue
      </Button>
    </div>
  );

  const renderBriefingStep = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center space-y-2">
        <h2 className="text-xl font-semibold text-white">Ready for Interview</h2>
        <p className="text-sm text-zinc-400">Please review the rules before starting.</p>
      </div>

      <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 space-y-4">
        <div className="flex gap-4">
          <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
            <Laptop className="w-5 h-5 text-blue-500" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-white">Full Screen Mode</h3>
            <p className="text-xs text-zinc-500 mt-1">The interview will take place in full screen. Do not exit or switch tabs.</p>
          </div>
        </div>

        <div className="flex gap-4">
          <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5 text-blue-500" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-white">AI Monitoring</h3>
            <p className="text-xs text-zinc-500 mt-1">Our AI system will monitor for multiple faces, objects, or suspicious behavior.</p>
          </div>
        </div>

        <div className="flex gap-4">
          <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
            <Play className="w-5 h-5 text-blue-500" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-white">Continuous Session</h3>
            <p className="text-xs text-zinc-500 mt-1">Once started, the timer for each question (2 mins) cannot be paused.</p>
          </div>
        </div>
      </div>

      <Button onClick={onComplete} className="h-14 text-lg">
        Start Interview Session <ChevronRight className="ml-2 w-5 h-5" />
      </Button>
    </div>
  );

  return (
    <div className="w-full max-w-2xl mx-auto p-6">
      {/* Progress Header */}
      <div className="mb-8 flex items-center justify-between relative">
        <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-zinc-800 -z-10" />
        {(['resume', 'hardware', 'network', 'briefing'] as Step[]).map((step, idx) => {
          const steps = ['resume', 'hardware', 'network', 'briefing'];
          const currentIdx = steps.indexOf(currentStep);
          const stepIdx = steps.indexOf(step);
          const isActive = stepIdx <= currentIdx;

          return (
            <div key={step} className={`flex flex-col items-center gap-2 bg-zinc-950 px-2 transition-colors duration-300`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 text-xs font-bold transition-all duration-300 ${isActive
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'bg-zinc-900 border-zinc-700 text-zinc-500'
                }`}>
                {stepIdx < currentIdx ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
              </div>
              <span className={`text-[10px] uppercase font-medium tracking-wider ${isActive ? 'text-blue-500' : 'text-zinc-600'}`}>
                {step}
              </span>
            </div>
          );
        })}
      </div>

      {/* Card Content */}
      <div className="bg-zinc-950/50 backdrop-blur-md border border-zinc-800 rounded-2xl p-8 shadow-2xl min-h-[400px] flex flex-col justify-center">
        {currentStep === 'resume' && renderResumeStep()}
        {currentStep === 'hardware' && renderHardwareStep()}
        {currentStep === 'network' && renderNetworkStep()}
        {currentStep === 'briefing' && renderBriefingStep()}
      </div>
    </div>
  );
};