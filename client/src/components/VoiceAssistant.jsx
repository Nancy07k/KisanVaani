import { AlertTriangle, Eraser, Mic, MicOff, Send, Square } from 'lucide-react';
import { UI_COPY } from '../utils/translations';

export default function VoiceAssistant({
  language,
  draftText,
  onChangeDraft,
  onSend,
  isSending,
  speechState,
  includeWeatherContext,
  hasWeatherData,
  onToggleWeatherContext,
}) {
  const copy = UI_COPY[language] || UI_COPY.hi;
  const {
    status,
    isSupported,
    interimTranscript,
    error: speechError,
    startListening,
    stopListening,
    clearError,
  } = speechState;

  const isListening = status === 'listening';
  const isPermission = status === 'permission';
  const isProcessing = status === 'processing';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!draftText.trim() || isSending) return;
    onSend(draftText);
  };

  return (
    <section
      aria-label="Voice and text input"
      className="rounded-2xl border border-emerald-200 bg-white p-4 sm:p-5 shadow-sm"
    >
      {/* Microphone Hero Control */}
      <div className="flex flex-col items-center text-center">
        <div className="relative flex items-center justify-center">
          {isListening && (
            <span
              aria-hidden="true"
              className="mic-pulse-ring absolute h-20 w-20 rounded-full bg-emerald-400/50"
            />
          )}
          <button
            type="button"
            onClick={isListening ? stopListening : startListening}
            disabled={!isSupported || isPermission || isProcessing || isSending}
            aria-label={isListening ? copy.micStop : copy.micStart}
            className={`relative z-10 flex h-16 w-16 items-center justify-center rounded-full shadow-md transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-400 ${
              !isSupported
                ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                : isListening
                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                  : 'bg-emerald-700 text-white hover:bg-emerald-800 active:scale-95'
            }`}
          >
            {!isSupported ? (
              <MicOff className="h-7 w-7" aria-hidden="true" />
            ) : isListening ? (
              <Square className="h-6 w-6 fill-current" aria-hidden="true" />
            ) : (
              <Mic className="h-7 w-7" aria-hidden="true" />
            )}
          </button>
        </div>

        <p className="mt-2.5 text-sm font-semibold text-emerald-950" aria-live="polite">
          {isListening
            ? copy.micListening
            : isPermission
              ? copy.micPermission
              : isProcessing
                ? copy.micProcessing
                : isSupported
                  ? copy.micStart
                  : language === 'bho'
                    ? 'वॉइस इनपुट उपलब्ध नइखे — नीचे टाइप करीं'
                    : 'वॉइस इनपुट उपलब्ध नहीं — नीचे टाइप करें'}
        </p>

        {interimTranscript && (
          <div className="mt-2 w-full max-w-xl rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            <span className="font-semibold">सुन रहे हैं: </span>
            <span>{interimTranscript}</span>
          </div>
        )}

        {speechError && (
          <div
            role="alert"
            className="mt-3 flex w-full items-start justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-left text-xs sm:text-sm text-amber-950"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span>{speechError}</span>
            </div>
            <button
              type="button"
              onClick={clearError}
              className="shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold text-amber-900 hover:bg-amber-200/70"
            >
              OK
            </button>
          </div>
        )}
      </div>

      {/* Editable Transcript / Text Fallback Form */}
      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <div>
          <label htmlFor="farmer-question-input" className="sr-only">
            {copy.inputPlaceholder}
          </label>
          <textarea
            id="farmer-question-input"
            rows={3}
            value={draftText}
            onChange={(e) => onChangeDraft(e.target.value)}
            placeholder={copy.inputPlaceholder}
            maxLength={2000}
            className="w-full resize-y rounded-xl border border-emerald-300 bg-emerald-50/30 px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-500 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            {hasWeatherData && (
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-emerald-900">
                <input
                  type="checkbox"
                  checked={includeWeatherContext}
                  onChange={(e) => onToggleWeatherContext(e.target.checked)}
                  className="h-4 w-4 rounded border-emerald-400 text-emerald-700 focus:ring-emerald-600"
                />
                <span>{copy.weatherContextToggle}</span>
              </label>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {draftText.trim().length > 0 && (
              <button
                type="button"
                onClick={() => onChangeDraft('')}
                disabled={isSending}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <Eraser className="h-4 w-4" aria-hidden="true" />
                <span>{copy.clearDraft}</span>
              </button>
            )}

            <button
              type="submit"
              disabled={!draftText.trim() || isSending}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-emerald-400"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{isSending ? copy.sendingButton : copy.sendButton}</span>
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
