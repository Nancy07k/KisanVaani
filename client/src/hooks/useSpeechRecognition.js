import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createSpeechRecognitionSession,
  getSpeechRecognitionSupport,
} from '../services/speechRecognition';

export function useSpeechRecognition({ language = 'hi', onFinalTranscript }) {
  const [status, setStatus] = useState('idle'); // idle | permission | listening | processing | failed
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState(null);

  const sessionRef = useRef(null);
  const hasErrorRef = useRef(false);
  const support = useMemo(() => getSpeechRecognitionSupport(language), [language]);

  useEffect(() => {
    if (sessionRef.current) {
      try {
        sessionRef.current.abort();
      } catch {
        // ignore abort errors on language change
      }
      sessionRef.current = null;
      setInterimTranscript('');
      setStatus('idle');
    }
  }, [language]);

  useEffect(() => {
    return () => {
      try {
        sessionRef.current?.abort();
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  const stopListening = useCallback(() => {
    if (!sessionRef.current) return;
    setStatus('processing');
    try {
      sessionRef.current.stop();
    } catch {
      setStatus('idle');
    }
  }, []);

  const startListening = useCallback(() => {
    if (!support.supported) {
      setStatus('failed');
      setError(support.note[language] || support.note.hi);
      return;
    }

    if (status === 'listening' || status === 'permission') {
      stopListening();
      return;
    }

    setError(null);
    setInterimTranscript('');
    hasErrorRef.current = false;
    setStatus('permission');

    try {
      const session = createSpeechRecognitionSession({
        language,
        onStart: () => {
          setStatus('listening');
        },
        onTranscript: ({ finalText, interimText }) => {
          setInterimTranscript(interimText);
          if (finalText) {
            onFinalTranscript?.(finalText);
          }
        },
        onError: ({ message }) => {
          hasErrorRef.current = true;
          setStatus('failed');
          setError(message);
          setInterimTranscript('');
        },
        onEnd: () => {
          sessionRef.current = null;
          setInterimTranscript('');
          if (!hasErrorRef.current) {
            setStatus('idle');
          }
        },
      });

      sessionRef.current = session;
      session.start();
    } catch {
      setStatus('failed');
      setError(
        language === 'bho'
          ? 'माइक चालू ना हो सकल। कृपया नीचे टाइप क के पूछीं।'
          : 'माइक्रोफोन शुरू नहीं हो सका। कृपया नीचे लिखकर पूछें।'
      );
    }
  }, [language, onFinalTranscript, status, stopListening, support]);

  const clearError = useCallback(() => {
    setError(null);
    if (status === 'failed') {
      setStatus('idle');
    }
  }, [status]);

  return {
    status,
    isSupported: support.supported,
    isBhojpuriFallback: support.isBhojpuriFallback,
    supportNote: support.note[language] || support.note.hi,
    interimTranscript,
    error,
    startListening,
    stopListening,
    clearError,
  };
}
