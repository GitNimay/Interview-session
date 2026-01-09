import { useState, useRef, useCallback, useEffect } from 'react';
import RecordRTC from 'recordrtc';
import { uploadVideo } from '../services/cloudinary';

export const useInterviewRecording = () => {
    const [isRecording, setIsRecording] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const recorderRef = useRef<RecordRTC | null>(null);
    const streamRef = useRef<MediaStream | null>(null);

    const startRecording = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            streamRef.current = stream;

            const recorder = new RecordRTC(stream, {
                type: 'video',
                mimeType: 'video/webm;codecs=vp8',
                disableLogs: true
            });

            recorder.startRecording();
            recorderRef.current = recorder;
            setIsRecording(true);
            return stream; // Return stream for video preview if needed
        } catch (err: any) {
            console.error("Recording Start Error:", err);
            setError("Failed to access camera/microphone.");
            return null;
        }
    }, []);

    const stopAndUpload = useCallback(async (): Promise<{ url: string | null; blob: Blob | null }> => {
        if (!recorderRef.current) return null;

        return new Promise((resolve, reject) => {
            recorderRef.current!.stopRecording(async () => {
                const blob = recorderRef.current!.getBlob();

                // Stop tracks
                if (streamRef.current) {
                    streamRef.current.getTracks().forEach(t => t.stop());
                    streamRef.current = null;
                }

                setIsRecording(false);
                setUploading(true);
                setUploadProgress(1); // Start indicator

                try {
                    const url = await uploadVideo(blob, (percent) => {
                        setUploadProgress(percent);
                    });
                    setUploading(false);
                    resolve({ url, blob });
                } catch (err: any) {
                    console.error("Upload Error:", err);
                    setError("Failed to upload recording.");
                    setUploading(false);
                    resolve({ url: null, blob: null });
                }
            });
        });
    }, []);

    return {
        isRecording,
        uploading,
        uploadProgress,
        startRecording,
        stopAndUpload,
        error,
        stream: streamRef.current
    };
};
