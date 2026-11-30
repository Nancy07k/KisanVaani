import { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import CropCheck from './pages/CropCheck';
import Home from './pages/Home';
import Schemes from './pages/Schemes';
import Weather from './pages/Weather';
import {
  checkHealth,
  deleteChatHistory,
  fetchChatHistory,
  sendChatMessage,
} from './services/api';
import {
  getSpeechSynthesisStatus,
  speakText,
  stopSpeaking,
  subscribeVoicesChanged,
} from './services/speechSynthesis';

function makeId(prefix = 'msg') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [activePage, setActivePage] = useState('home');
  const [language, setLanguage] = useState('hi');
  const [healthStatus, setHealthStatus] = useState(null);

  // Chat state
  const [messages, setMessages] = useState([]);
  const [draftText, setDraftText] = useState('');
  const [conversationId, setConversationId] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const [lastFailedQuestion, setLastFailedQuestion] = useState('');

  // History persistence state
  const [persistenceAvailable, setPersistenceAvailable] = useState(false);
  const [conversations, setConversations] = useState([]);

  // Shared weather context (explicitly fetched by user)
  const [weatherData, setWeatherData] = useState(null);
  const [includeWeatherContext, setIncludeWeatherContext] = useState(true);

  // Speech synthesis state
  const [speechSynthesisState, setSpeechSynthesisState] = useState(() =>
    getSpeechSynthesisStatus('hi')
  );
  const [activeSpeakingId, setActiveSpeakingId] = useState(null);
  const [spokenIds, setSpokenIds] = useState(() => new Set());
  const draftRef = useRef(draftText);
  draftRef.current = draftText;
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  // Check backend health & history on mount
  const loadHealthAndHistory = useCallback(async () => {
    try {
      const health = await checkHealth();
      setHealthStatus(health);
    } catch {
      setHealthStatus({ status: 'offline', aiConfigured: false });
    }

    try {
      const hist = await fetchChatHistory();
      setPersistenceAvailable(Boolean(hist?.persistenceAvailable));
      setConversations(Array.isArray(hist?.conversations) ? hist.conversations : []);
    } catch {
      setPersistenceAvailable(false);
    }
  }, []);

  useEffect(() => {
    loadHealthAndHistory();
    const onFocus = () => {
      loadHealthAndHistory();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadHealthAndHistory]);

  useEffect(() => {
    setSpeechSynthesisState(getSpeechSynthesisStatus(language));
    const unsubscribe = subscribeVoicesChanged(() => {
      setSpeechSynthesisState(getSpeechSynthesisStatus(language));
    });
    return unsubscribe;
  }, [language]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const handleFinalTranscript = useCallback((finalChunk) => {
    const existing = draftRef.current.trim();
    setDraftText(existing ? `${existing} ${finalChunk}` : finalChunk);
  }, []);

  const speechState = useSpeechRecognition({
    language,
    onFinalTranscript: handleFinalTranscript,
  });

  const handlePlayText = useCallback(
    (id, text) => {
      const started = speakText({
        text,
        language,
        onStart: () => {
          setActiveSpeakingId(id);
          setSpokenIds((prev) => new Set(prev).add(id));
        },
        onEnd: () => {
          setActiveSpeakingId((curr) => (curr === id ? null : curr));
        },
        onError: () => {
          setActiveSpeakingId(null);
        },
      });
      if (!started) {
        setActiveSpeakingId(null);
      }
    },
    [language]
  );

  const handlePlayMessage = useCallback(
    (msg) => {
      handlePlayText(msg.id, msg.content);
    },
    [handlePlayText]
  );

  const handleStopSpeaking = useCallback(() => {
    stopSpeaking();
    setActiveSpeakingId(null);
  }, []);

  const buildWeatherContextPayload = () => {
    if (!includeWeatherContext || !weatherData?.current) return null;
    return {
      locationName: weatherData.locationName,
      observedAt: weatherData.current.observedAt,
      temperatureC: weatherData.current.temperatureC,
      humidity: weatherData.current.humidity,
      windSpeedKmh: weatherData.current.windSpeedKmh,
      precipitationMm: weatherData.current.precipitationMm,
      conditionLabel: weatherData.current.condition?.en || 'Observed',
    };
  };

  const handleSendMessage = useCallback(
    async (rawText, { removeLastFailed = false } = {}) => {
      const text = rawText.trim();
      if (!text || isSending) return;

      stopSpeaking();
      setActiveSpeakingId(null);
      setChatError('');
      setLastFailedQuestion('');

      const baseMessages = removeLastFailed
        ? messagesRef.current.slice(0, -1)
        : messagesRef.current;

      const userMsg = {
        id: makeId('user'),
        role: 'user',
        content: text,
        timestamp: new Date().toISOString(),
        failed: false,
      };

      const boundedHistory = baseMessages
        .filter((m) => !m.failed)
        .slice(-8)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      setMessages([...baseMessages, userMsg]);
      setDraftText('');
      setIsSending(true);

      try {
        const res = await sendChatMessage({
          message: text,
          language,
          conversationId,
          history: boundedHistory,
          weatherContext: buildWeatherContextPayload(),
        });

        const assistantMsg = {
          id: makeId('assistant'),
          role: 'assistant',
          content: res.answer,
          timestamp: new Date().toISOString(),
        };

        setConversationId(res.conversationId);
        setMessages((prev) => [...prev, assistantMsg]);

        if (res.persisted) {
          fetchChatHistory()
            .then((hist) => {
              setPersistenceAvailable(Boolean(hist?.persistenceAvailable));
              setConversations(Array.isArray(hist?.conversations) ? hist.conversations : []);
            })
            .catch(() => {});
        }
      } catch (err) {
        if (err?.code === 'BACKEND_OFFLINE' || err?.code === 'NETWORK_ERROR') {
          setHealthStatus({ status: 'offline', aiConfigured: false });
        }
        setMessages((prev) =>
          prev.map((m) => (m.id === userMsg.id ? { ...m, failed: true } : m))
        );
        setChatError(err.message || 'उत्तर प्राप्त नहीं हो सका। कृपया पुनः प्रयास करें।');
        setLastFailedQuestion(text);
      } finally {
        setIsSending(false);
      }
    },
    [conversationId, includeWeatherContext, isSending, language, weatherData]
  );

  const handleRetryLast = useCallback(() => {
    if (!lastFailedQuestion) return;
    handleSendMessage(lastFailedQuestion, { removeLastFailed: true });
  }, [handleSendMessage, lastFailedQuestion]);

  const handleNewChat = useCallback(() => {
    stopSpeaking();
    setActiveSpeakingId(null);
    setMessages([]);
    setConversationId(null);
    setChatError('');
    setLastFailedQuestion('');
  }, []);

  const handleSelectConversation = useCallback((conv) => {
    stopSpeaking();
    setActiveSpeakingId(null);
    setConversationId(conv.id);
    setLanguage(conv.language || 'hi');
    setMessages(
      (conv.messages || []).map((m, idx) => ({
        id: `${conv.id}-${idx}`,
        role: m.role,
        content: m.content,
        timestamp: m.timestamp,
      }))
    );
    setChatError('');
  }, []);

  const handleDeleteConversation = useCallback(
    async (id) => {
      try {
        await deleteChatHistory(id);
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (conversationId === id) {
          handleNewChat();
        }
      } catch (err) {
        setChatError(err.message || 'बातचीत हटाई नहीं जा सकी।');
      }
    },
    [conversationId, handleNewChat]
  );

  return (
    <div className="min-h-screen flex flex-col bg-emerald-50/40 text-slate-900">
      <Navbar
        activePage={activePage}
        onNavigate={setActivePage}
        language={language}
        healthStatus={healthStatus}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:py-6">
        {activePage === 'home' && (
          <Home
            language={language}
            onChangeLanguage={setLanguage}
            draftText={draftText}
            onChangeDraft={setDraftText}
            messages={messages}
            isSending={isSending}
            chatError={chatError}
            onSendMessage={handleSendMessage}
            onRetryLast={lastFailedQuestion ? handleRetryLast : null}
            speechState={speechState}
            speechSynthesisState={speechSynthesisState}
            activeSpeakingId={activeSpeakingId}
            spokenIds={spokenIds}
            onPlayMessage={handlePlayMessage}
            onStopSpeaking={handleStopSpeaking}
            includeWeatherContext={includeWeatherContext}
            weatherData={weatherData}
            onToggleWeatherContext={setIncludeWeatherContext}
            persistenceAvailable={persistenceAvailable}
            conversations={conversations}
            activeConversationId={conversationId}
            onSelectConversation={handleSelectConversation}
            onDeleteConversation={handleDeleteConversation}
            onNewChat={handleNewChat}
          />
        )}

        {activePage === 'weather' && (
          <Weather
            language={language}
            weatherData={weatherData}
            onWeatherLoaded={setWeatherData}
          />
        )}

        {activePage === 'crop' && (
          <CropCheck
            language={language}
            speechSynthesisState={speechSynthesisState}
            activeSpeakingId={activeSpeakingId}
            spokenIds={spokenIds}
            onPlayText={handlePlayText}
            onStopSpeaking={handleStopSpeaking}
          />
        )}

        {activePage === 'schemes' && <Schemes language={language} />}
      </main>

      <footer className="border-t border-emerald-200 bg-white py-4 text-center text-xs text-slate-600">
        <p>
          KisanVaani • Team Bhoomimitr • Voice-first AI agricultural assistance for Indian farmers
        </p>
      </footer>
    </div>
  );
}
