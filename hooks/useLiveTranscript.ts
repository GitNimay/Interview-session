import { useState, useCallback, useRef, useEffect } from 'react';
import RecordRTC, { StereoAudioRecorder } from 'recordrtc';
import { uploadAudio, requestTranscription, fetchTranscriptStatus } from '../services/assemblyai';

export const useLiveTranscript = () => {
    const [transcript, setTranscript] = useState<string[]>([]);
    const [partialTranscript, setPartialTranscript] = useState<string>(""); // Used for "Processing..." status
    const [isListening, setIsListening] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const recorderRef = useRef<RecordRTC | null>(null);
    const streamRef = useRef<MediaStream | null>(null);

    const startListening = useCallback(async () => {
        if (isListening) return;
        setError(null);
        setPartialTranscript("Recording...");

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            const recorder = new RecordRTC(stream, {
                type: 'audio',
                mimeType: 'audio/wav',
                recorderType: StereoAudioRecorder,
                numberOfAudioChannels: 1
            });

            recorder.startRecording();
            recorderRef.current = recorder;
            setIsListening(true);

        } catch (err: any) {
            console.error("Mic Error:", err);
            setError("Microphone access denied.");
            setPartialTranscript("");
        }
    }, [isListening]);

    // Stop recording and trigger transcription
    const stopListening = useCallback(async () => {
        if (!recorderRef.current || !isListening) return;

        return new Promise<void>((resolve) => {
            const recorder = recorderRef.current!;
            recorder.stopRecording(async () => {
                const blob = recorder.getBlob();
                setIsListening(false);

                // Clean up stream
                if (streamRef.current) {
                    streamRef.current.getTracks().forEach(t => t.stop());
                    streamRef.current = null;
                }
                recorderRef.current = null;

                setPartialTranscript("Uploading audio...");

                try {
                    // 1. Upload
                    const audioUrl = await uploadAudio(blob);
                    setPartialTranscript("Transcribing...");

                    // 2. Request Transcription
                    const id = await requestTranscription(audioUrl);

                    // 3. Poll
                    const pollInterval = setInterval(async () => {
                        try {
                            const data = await fetchTranscriptStatus(id);
                            if (data.status === 'completed') {
                                clearInterval(pollInterval);
                                setTranscript(prev => [...prev, data.text || "(No speech detected)"]);
                                setPartialTranscript(""); // Clear status
                            } else if (data.status === 'error') {
                                clearInterval(pollInterval);
                                setError("Transcription failed.");
                                setPartialTranscript("");
                            }
                            // else: queued or processing, keep polling
                        } catch (err) {
                            clearInterval(pollInterval);
                            console.error(err);
                        }
                    }, 1000); // Poll every 1s

                } catch (err: any) {
                    console.error("Transcription Flow Error:", err);
                    setError(err.message);
                    setPartialTranscript("");
                }
                resolve();
            });
        });
    }, [isListening]);

    const resetTranscript = useCallback(() => {
        setTranscript([]);
        setPartialTranscript("");
    }, []);

    return {
        transcript,
        partialTranscript, // Will show "Recording..." -> "Transcribing..."
        isListening,
        startListening,
        stopListening,
        resetTranscript,
        error
    };
};
