import { CloudSun, Landmark, Leaf, MessageSquareText, Sprout } from 'lucide-react';
import { UI_COPY } from '../utils/translations';

export default function Navbar({ activePage, onNavigate, language, healthStatus }) {
  const copy = UI_COPY[language] || UI_COPY.hi;

  const navItems = [
    { id: 'home', label: copy.navAssistant, icon: MessageSquareText },
    { id: 'weather', label: copy.navWeather, icon: CloudSun },
    { id: 'crop', label: copy.navCrop, icon: Leaf },
    { id: 'schemes', label: copy.navSchemes, icon: Landmark },
  ];

  const isBackendOnline = healthStatus?.status === 'ok';
  const isAiReady = Boolean(healthStatus?.aiConfigured);

  return (
    <header className="sticky top-0 z-30 border-b border-emerald-200 bg-white/95 backdrop-blur-sm shadow-xs">
      <div className="mx-auto max-w-6xl px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-xl p-1"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
              <Sprout className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight text-emerald-900">
                  KisanVaani
                </span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                  Bhoomimitr
                </span>
              </div>
              <p className="text-xs text-slate-600">{copy.brandSubtitle}</p>
            </div>
          </button>

          <div className="flex items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium ${
                isBackendOnline
                  ? isAiReady
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
              title={
                isBackendOnline
                  ? isAiReady
                    ? 'API and Gemini AI ready'
                    : 'API online; configure AI key on backend server'
                  : 'Backend server unreachable'
              }
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isBackendOnline
                    ? isAiReady
                      ? 'bg-emerald-600'
                      : 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
              />
              {isBackendOnline ? (isAiReady ? 'AI Ready' : 'API Online • Key Needed') : 'Server Offline'}
            </span>
          </div>
        </div>

        <nav
          aria-label="Primary navigation"
          className="mt-3 flex gap-2 overflow-x-auto pb-1"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  isActive
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'border border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
