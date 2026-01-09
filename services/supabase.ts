
import { createClient } from '@supabase/supabase-js';

// These must be provided in .env.local
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(
    SUPABASE_URL || '',
    SUPABASE_ANON_KEY || ''
);

export type InterviewSession = {
    session_id: string;
    temp_user_id: string;
    candidate_name?: string;
    job_role: string;
    status: 'scheduled' | 'in-progress' | 'completed' | 'expired';
    expires_at: string;
    recording_url?: string;
    transcript?: any;
};

export const verifySession = async (userId: string, password: string): Promise<{ success: boolean; session?: InterviewSession; error?: string }> => {
    if (!SUPABASE_URL) return { success: false, error: "System Configuration Error: Missing Database URL" };

    try {
        // 1. Find session by user_id
        const { data, error } = await supabase
            .from('interview_sessions')
            .select('*')
            .eq('temp_user_id', userId)
            .eq('temp_password', password) // Use carefully; ideally RLS or RP should handle this
            .single();

        if (error || !data) {
            return { success: false, error: "Invalid credentials." };
        }

        const session = data as InterviewSession;

        // 2. Check Expiry
        if (new Date(session.expires_at) < new Date()) {
            return { success: false, error: "Session has expired." };
        }

        // 3. Check Status
        if (session.status === 'completed') {
            return { success: false, error: "Interview already completed." };
        }

        return { success: true, session };
    } catch (err: any) {
        return { success: false, error: err.message };
    }
};

export const startSession = async (sessionId: string) => {
    return await supabase
        .from('interview_sessions')
        .update({ status: 'in-progress', started_at: new Date().toISOString() })
        .eq('session_id', sessionId);
};

export const endSession = async (sessionId: string, recordingUrl: string, transcript: any = {}, aiAnalysis: any = {}) => {
    return await supabase
        .from('interview_sessions')
        .update({
            status: 'completed',
            ended_at: new Date().toISOString(),
            recording_url: recordingUrl,
            transcript: transcript,
            ai_analysis: aiAnalysis
        })
        .eq('session_id', sessionId);
};
