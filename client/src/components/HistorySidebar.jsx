import { Database, History, PlusCircle, Trash2 } from 'lucide-react';
import { UI_COPY } from '../utils/translations';

export default function HistorySidebar({
  language,
  persistenceAvailable,
  conversations,
  activeConversationId,
  onSelectConversation,
  onDeleteConversation,
  onNewChat,
}) {
  const copy = UI_COPY[language] || UI_COPY.hi;

  return (
    <aside
      aria-label={copy.historyTitle}
      className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-emerald-950">
          <History className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <span>{copy.historyTitle}</span>
        </div>
        <button
          type="button"
          onClick={onNewChat}
          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
        >
          <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.newChat}</span>
        </button>
      </div>

      {!persistenceAvailable ? (
        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <p>{copy.historyStatelessNote}</p>
        </div>
      ) : conversations.length === 0 ? (
        <p className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3 text-xs text-slate-600">
          {language === 'bho'
            ? 'अभी कवनो पुरान बातचीत सेव नइखे।'
            : 'अभी कोई पिछली बातचीत सहेजी नहीं गई है।'}
        </p>
      ) : (
        <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {conversations.map((conv) => {
            const isSelected = conv.id === activeConversationId;
            return (
              <li
                key={conv.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                    : 'border-emerald-100 bg-white hover:bg-emerald-50/60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectConversation(conv)}
                  className="flex-1 truncate text-left font-medium"
                  title={conv.title}
                >
                  {conv.title || 'बातचीत'}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteConversation(conv.id)}
                  aria-label={`Delete conversation ${conv.title}`}
                  className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
