import { AlertCircle, CheckCircle2, Languages } from 'lucide-react';
import { getSpeechRecognitionSupport } from '../services/speechRecognition';
import { UI_COPY } from '../utils/translations';

export default function LanguageSelector({ language, onChangeLanguage }) {
  const copy = UI_COPY[language] || UI_COPY.hi;
  const speechSupport = getSpeechRecognitionSupport(language);

  return (
    <section
      aria-label={copy.languageLabel}
      className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
          <Languages className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <span>{copy.languageLabel}</span>
        </div>

        <div className="inline-flex rounded-xl border border-emerald-200 bg-emerald-50 p-1" role="group" aria-label="Language choice">
          <button
            type="button"
            onClick={() => onChangeLanguage('hi')}
            aria-pressed={language === 'hi'}
            className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-all ${
              language === 'hi'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-emerald-900 hover:bg-emerald-100'
            }`}
          >
            {copy.hindiLabel}
          </button>
          <button
            type="button"
            onClick={() => onChangeLanguage('bho')}
            aria-pressed={language === 'bho'}
            className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-all ${
              language === 'bho'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-emerald-900 hover:bg-emerald-100'
            }`}
          >
            {copy.bhojpuriLabel}
          </button>
        </div>
      </div>

      <div
        className={`mt-3 flex items-start gap-2 rounded-xl px-3 py-2 text-xs ${
          !speechSupport.supported || speechSupport.isBhojpuriFallback
            ? 'border border-amber-200 bg-amber-50 text-amber-900'
            : 'border border-emerald-100 bg-emerald-50/70 text-emerald-900'
        }`}
      >
        {!speechSupport.supported || speechSupport.isBhojpuriFallback ? (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
        )}
        <p>{speechSupport.note[language] || speechSupport.note.hi}</p>
      </div>
    </section>
  );
}
