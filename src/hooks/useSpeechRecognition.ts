import { useState, useEffect, useRef, useCallback } from 'react';

// Web Speech API interface declarations for TypeScript compatibility
export interface IWindowWithSpeech extends Window {
  SpeechRecognition?: any;
  webkitSpeechRecognition?: any;
}

export interface UseSpeechRecognitionOptions {
  lang?: string;
  continuous?: boolean;
  interimResults?: boolean;
  onResult?: (transcript: string, isFinal: boolean) => void;
  onError?: (error: string) => void;
}

export interface SpeechRecognitionHook {
  isSupported: boolean;
  isListening: boolean;
  transcript: string;
  interimTranscript: string;
  error: string | null;
  startListening: (options?: { lang?: string }) => void;
  stopListening: () => void;
  resetTranscript: () => void;
  simulateTranscript: (text: string) => void;
}

export function useSpeechRecognition(options: UseSpeechRecognitionOptions = {}): SpeechRecognitionHook {
  const {
    lang = 'en-IN',
    continuous = false,
    interimResults = true,
    onResult,
    onError,
  } = options;

  const [isSupported, setIsSupported] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const win = window as unknown as IWindowWithSpeech;
    const SpeechRecognitionClass = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (SpeechRecognitionClass) {
      setIsSupported(true);
      try {
        const recognition = new SpeechRecognitionClass();
        recognition.continuous = continuous;
        recognition.interimResults = interimResults;
        recognition.lang = lang;

        recognition.onstart = () => {
          setIsListening(true);
          setError(null);
        };

        recognition.onresult = (event: any) => {
          let currentInterim = '';
          let currentFinal = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const item = event.results[i];
            const text = item[0].transcript;
            if (item.isFinal) {
              currentFinal += text;
            } else {
              currentInterim += text;
            }
          }

          if (currentFinal) {
            const trimmed = currentFinal.trim();
            setTranscript(trimmed);
            setInterimTranscript('');
            onResult?.(trimmed, true);
          } else {
            setInterimTranscript(currentInterim);
            onResult?.(currentInterim, false);
          }
        };

        recognition.onerror = (event: any) => {
          let errorMsg = 'Speech recognition error';
          if (event.error === 'not-allowed') {
            errorMsg = 'Microphone access was denied. Please allow microphone permissions in your browser.';
          } else if (event.error === 'no-speech') {
            errorMsg = 'No speech detected. Please try speaking clearly.';
          } else if (event.error === 'network') {
            errorMsg = 'Network error during speech recognition.';
          } else if (event.error === 'service-not-allowed') {
            errorMsg = 'Speech recognition service is not available.';
          } else {
            errorMsg = event.message || `Speech recognition error: ${event.error}`;
          }

          setError(errorMsg);
          setIsListening(false);
          onError?.(errorMsg);
        };

        recognition.onend = () => {
          setIsListening(false);
          setInterimTranscript('');
        };

        recognitionRef.current = recognition;
      } catch (err: any) {
        setIsSupported(false);
        setError('Failed to initialize speech recognition.');
      }
    } else {
      setIsSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, [lang, continuous, interimResults, onResult, onError]);

  const startListening = useCallback((opts?: { lang?: string }) => {
    setError(null);
    if (!recognitionRef.current) {
      setError('Web Speech API is not supported in this browser. You can type or use the quick voice samples below.');
      return;
    }

    try {
      if (opts?.lang) {
        recognitionRef.current.lang = opts.lang;
      }
      recognitionRef.current.start();
    } catch (err: any) {
      // In case start() was called while already running
      if (err.name === 'InvalidStateError') {
        try {
          recognitionRef.current.stop();
          setTimeout(() => {
            try {
              recognitionRef.current.start();
            } catch {
              // ignore
            }
          }, 100);
        } catch {
          // ignore
        }
      } else {
        setError(err.message || 'Could not start speech recognition.');
      }
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  }, [isListening]);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setError(null);
  }, []);

  const simulateTranscript = useCallback((text: string) => {
    setError(null);
    setTranscript(text);
    setInterimTranscript('');
    onResult?.(text, true);
  }, [onResult]);

  return {
    isSupported,
    isListening,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
    resetTranscript,
    simulateTranscript,
  };
}
