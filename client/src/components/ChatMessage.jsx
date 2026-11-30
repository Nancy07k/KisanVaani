import { Bot, User } from 'lucide-react';
import VoiceControls from './VoiceControls';

export default function ChatMessage({
  message,
  language,
  speechSynthesisState,
  activeSpeakingId,
  spokenIds,
  onPlayMessage,
  onStopSpeaking,
}) {
  const isUser = message.role === 'user';
  const isSpeaking = activeSpeakingId === message.id;
  const hasSpokenOnce = spokenIds.has(message.id);

  const formattedTime = message.timestamp
    ? new Date(message.timestamp).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white shadow-xs">
          <Bot className="h-5 w-5" aria-hidden="true" />
        </div>
      )}

      <div
        className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 shadow-xs ${
          isUser
            ? 'rounded-tr-sm bg-emerald-700 text-white'
            : 'rounded-tl-sm border border-emerald-200 bg-white text-slate-900'
        }`}
      >
        <div className="mb-1 flex items-center justify-between gap-4 text-[11px] opacity-80">
          <span className="font-semibold">
            {isUser ? (language === 'bho' ? 'रउआ (Farmer)' : 'आप (Farmer)') : 'KisanVaani AI'}
          </span>
          {formattedTime && <span>{formattedTime}</span>}
        </div>

        <p className="whitespace-pre-wrap text-sm sm:text-base leading-relaxed">
          {message.content}
        </p>

        {!isUser && (
          <div className="mt-3 border-t border-emerald-100 pt-2.5">
            <VoiceControls
              isSupported={speechSynthesisState.available}
              isSpeaking={isSpeaking}
              hasSpokenOnce={hasSpokenOnce}
              language={language}
              statusNote={speechSynthesisState.voiceName ? null : speechSynthesisState.note}
              onPlay={() => onPlayMessage(message)}
              onStop={onStopSpeaking}
            />
          </div>
        )}
      </div>

      {isUser && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
          <User className="h-5 w-5" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
