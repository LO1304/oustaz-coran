"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, RotateCcw, Play, Pause } from "lucide-react";

interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob | null) => void;
  compact?: boolean;
  label?: string;
}

export default function AudioRecorder({
  onRecordingComplete,
  compact = false,
  label = "Enregistrer ma récitation",
}: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        onRecordingComplete(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setSeconds(0);

      timerRef.current = setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError(
        "Impossible d'accéder au microphone. Vérifiez les permissions du navigateur."
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const resetRecording = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setSeconds(0);
    onRecordingComplete(null);
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  return (
    <div
      className={`rounded-2xl border border-emerald-200/80 bg-white ${
        compact ? "p-3" : "p-5"
      } shadow-sm`}
    >
      {error && (
        <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}

      {!audioUrl ? (
        <div className="flex flex-col items-center gap-3">
          {isRecording ? (
            <>
              <div className="flex items-center gap-2 text-red-600 font-medium text-sm">
                <span className="h-2.5 w-2.5 rounded-full bg-red-600 animate-pulse" />
                Enregistrement en cours — {formatTime(seconds)}
              </div>
              <button
                type="button"
                onClick={stopRecording}
                className="flex items-center gap-2 rounded-full bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow hover:bg-red-700 transition cursor-pointer"
              >
                <Square className="h-4 w-4 fill-current" />
                Arrêter l&apos;enregistrement
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={startRecording}
              className={`flex items-center gap-2 rounded-full bg-emerald-700 ${
                compact ? "px-4 py-2 text-xs" : "px-6 py-3.5 text-sm"
              } font-semibold text-white shadow hover:bg-emerald-800 transition cursor-pointer`}
            >
              <Mic className="h-4 w-4" />
              {label}
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlay}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-700 text-white hover:bg-emerald-800 transition cursor-pointer"
              title={isPlaying ? "Pause" : "Réécouter"}
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 ml-0.5" />
              )}
            </button>
            <div>
              <p className="text-sm font-medium text-stone-800">
                Audio prêt ({formatTime(seconds)})
              </p>
              <p className="text-xs text-stone-500">
                Réécoutez avant d&apos;envoyer à votre Oustaz
              </p>
            </div>
            <audio
              ref={audioRef}
              src={audioUrl}
              onEnded={() => setIsPlaying(false)}
              className="hidden"
            />
          </div>

          <button
            type="button"
            onClick={resetRecording}
            className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-100 transition cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Recommencer
          </button>
        </div>
      )}
    </div>
  );
}
