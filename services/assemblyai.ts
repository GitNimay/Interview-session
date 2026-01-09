/**
 * AssemblyAI Async Transcription Service
 * Handles Upload -> Request Transcription -> Poll for Results
 */

const ASSEMBLYAI_API_KEY = import.meta.env.VITE_ASSEMBLYAI_API_KEY;

const UPLOAD_ENDPOINT = 'https://api.assemblyai.com/v2/upload';
const TRANSCRIPT_ENDPOINT = 'https://api.assemblyai.com/v2/transcript';

export const uploadAudio = async (blob: Blob): Promise<string> => {
    if (!ASSEMBLYAI_API_KEY) throw new Error("Missing AssemblyAI API Key");

    const response = await fetch(UPLOAD_ENDPOINT, {
        method: 'POST',
        headers: {
            'Authorization': ASSEMBLYAI_API_KEY
        },
        body: blob
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Audio upload failed");
    return data.upload_url;
};

export const requestTranscription = async (audioUrl: string): Promise<string> => {
    if (!ASSEMBLYAI_API_KEY) throw new Error("Missing AssemblyAI API Key");

    const response = await fetch(TRANSCRIPT_ENDPOINT, {
        method: 'POST',
        headers: {
            'Authorization': ASSEMBLYAI_API_KEY,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ audio_url: audioUrl })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Transcription request failed");
    return data.id;
};

export const fetchTranscriptStatus = async (transcriptId: string) => {
    if (!ASSEMBLYAI_API_KEY) throw new Error("Missing AssemblyAI API Key");

    const response = await fetch(`${TRANSCRIPT_ENDPOINT}/${transcriptId}`, {
        method: 'GET',
        headers: {
            'Authorization': ASSEMBLYAI_API_KEY
        }
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Fetch transcript failed");
    return data; // returns full object with status, text, etc.
};
