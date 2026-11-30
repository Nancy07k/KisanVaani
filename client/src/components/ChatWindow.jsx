import { useEffect, useRef } from 'react';
import { AlertCircle, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { UI_COPY } from '../utils/translations';
import ChatMessage from './ChatMessage';

export default function ChatWindow({
  messages,
  isWaiting,
  error,
  onRetryLast,
  onSelectSample,
  language,
  speechSynthesisState,
  activeSpeakingId,
  spokenIds,
  onPlayMessage,
  onStopSpeaking,
}) {
  const copy = UI_COPY[language] || UI_COPY.hi;
  const bottomRef = useRef(null);

  useEffect(() => {
    if (typeof bottomRef.current?.scrollIntoView === 'function') {
      bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length, isWaiting, error]);

  return (
    <section
      aria-label="Conversation"
      className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-5 min-h-[280px] max-h-[520px] overflow-y-auto space-y-4"
    >
      {messages.length === 0 && !isWaiting && !error && (
        <div className="py-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <Sparkles className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-lg font-bold text-emerald-950">{copy.emptyChatTitle}</h2>
          <p className="mt-1 text-sm text-slate-600">{copy.emptyChatHint}</p>

          <div className="mt-4 grid gap-2 sm:grid-cols-2 text-left">
            {copy.sampleQuestions.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => onSelectSample(sample)}
                className="rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-sm font-medium text-emerald-900 shadow-2xs transition-colors hover:border-emerald-400 hover:bg-emerald-50"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
      )}

      {messages.map((msg) => (
        <ChatMessage
          key={msg.id}
          message={msg}
          language={language}
          speechSynthesisState={speechSynthesisState}
          activeSpeakingId={activeSpeakingId}
          spokenIds={spokenIds}
          onPlayMessage={onPlayMessage}
          onStopSpeaking={onStopSpeaking}
        />
      ))}

      {isWaiting && (
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-white px-4 py-3 text-sm font-medium text-emerald-900 max-w-xs shadow-xs">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-700" aria-hidden="true" />
          <span>{copy.sendingButton}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
          {onRetryLast && (
            <button
              type="button"
              onClick={onRetryLast}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}
      <div ref={bottomRef} />
    </section>
  );
}
