import { RotateCcw, Square, Volume2, VolumeX } from 'lucide-react';
import { UI_COPY } from '../utils/translations';

export default function VoiceControls({
  isSupported,
  isSpeaking,
  hasSpokenOnce,
  language = 'hi',
  statusNote,
  onPlay,
  onStop,
}) {
  const copy = UI_COPY[language] || UI_COPY.hi;

  if (!isSupported) {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
        <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{copy.voiceUnavailable}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {isSpeaking ? (
        <button
          type="button"
          onClick={onStop}
          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          <span>{copy.stopAnswer}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onPlay}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
        >
          {hasSpokenOnce ? (
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{hasSpokenOnce ? copy.replayAnswer : copy.playAnswer}</span>
        </button>
      )}

      {statusNote && (
        <span className="text-[11px] text-slate-500">{statusNote}</span>
      )}
    </div>
  );
}
