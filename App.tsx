import React, { useState } from 'react';
import { CyberBackground } from './components/CyberBackground';
import { LoginScreen } from './components/LoginScreen';
import { InterviewRoom } from './components/InterviewRoom';
import { PreInterviewSetup } from './components/PreInterviewSetup';

export default function App() {
  // Session State
  const [session, setSession] = useState<any | null>(null);
  const [setupComplete, setSetupComplete] = useState(false);
  const [questions, setQuestions] = useState<string[]>([]);

  const handleJoin = (sessionData: any) => {
    setSession(sessionData);
  };

  const handleSetupComplete = () => {
    setSetupComplete(true);
  };

  const handleQuestionsGenerated = (generatedQuestions: string[]) => {
    setQuestions(generatedQuestions);
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center overflow-hidden bg-zinc-950 text-white selection:bg-blue-500/30">

      {/* Background Layer */}
      <CyberBackground />

      {/* Main Content Layer */}
      <main className="relative z-10 w-full flex flex-col items-center justify-center min-h-screen">
        {!session ? (
          <div className="p-4 w-full flex items-center justify-center">
            <LoginScreen onJoin={handleJoin} />
          </div>
        ) : !setupComplete ? (
          <PreInterviewSetup
            candidateName={session.candidate_name || session.temp_user_id}
            jobRole={session.job_role}
            onComplete={handleSetupComplete}
            onQuestionsGenerated={handleQuestionsGenerated}
          />
        ) : (
          <InterviewRoom
            session={session}
            questions={questions}
          />
        )}
      </main>

      {/* Footer Branding - Only show on login screen */}
      {!session && (
        <footer className="absolute bottom-4 text-center w-full z-10 opacity-30 text-xs text-zinc-500 pointer-events-none">
          SECURE INTERVIEW ENVIRONMENT V2.0.4
        </footer>
      )}
    </div>
  );
}