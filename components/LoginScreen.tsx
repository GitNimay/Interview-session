import React, { useState } from 'react';
import { User, Lock, ArrowRight, ScanFace } from 'lucide-react';
import { Input } from './Input';
import { Button } from './Button';
import { verifySession, InterviewSession } from '../services/supabase';
import { AlertCircle } from 'lucide-react';

interface LoginScreenProps {
  onJoin: (session: InterviewSession) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onJoin }) => {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !password) return;

    setIsLoading(true);
    setError(null);

    const result = await verifySession(userId, password);

    if (result.success && result.session) {
      onJoin(result.session);
    } else {
      setError(result.error || "Login failed");
    }

    setIsLoading(false);
  };

  return (
    <div className="relative z-10 w-full max-w-md p-8 mx-auto">
      {/* Card Container */}
      <div className="bg-black/40 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-8 shadow-2xl ring-1 ring-white/5 relative overflow-hidden">

        {/* Subtle top highlight */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent" />

        {/* Header */}
        <div className="text-center mb-8 space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800 mb-4 shadow-lg group">
            <ScanFace className="w-6 h-6 text-blue-500 group-hover:text-blue-400 transition-colors" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Interview Portal</h1>
          <p className="text-zinc-500 text-sm">Enter your credentials to access the secure room.</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center gap-3 text-red-500 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <Input
              id="userId"
              label="User ID"
              type="text"
              placeholder="e.g. CANDIDATE-01"
              icon={User}
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              required
              autoComplete="username"
            />

            <Input
              id="password"
              label="Password"
              type="password"
              placeholder="••••••••"
              icon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>

          <div className="pt-2">
            <Button type="submit" isLoading={isLoading}>
              Join the Room
              {!isLoading && <ArrowRight className="w-4 h-4 ml-2" />}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};