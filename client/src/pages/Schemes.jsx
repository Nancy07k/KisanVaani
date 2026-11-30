import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarCheck,
  ExternalLink,
  FileText,
  Landmark,
  Loader2,
  Phone,
  Search,
} from 'lucide-react';
import { fetchSchemes } from '../services/api';

const CATEGORIES = [
  { id: 'all', hi: 'सभी योजनाएं', bho: 'सभ योजना' },
  { id: 'income-support', hi: 'आय सहायता', bho: 'पैसा मदद' },
  { id: 'crop-insurance', hi: 'फसल बीमा', bho: 'फसल बीमा' },
  { id: 'credit', hi: 'कृषि ऋण', bho: 'खेती कर्ज' },
  { id: 'soil-health', hi: 'मिट्टी जांच', bho: 'माटी जांच' },
  { id: 'irrigation', hi: 'सिंचाई', bho: 'पटवन' },
  { id: 'market', hi: 'मंडी / बाजार', bho: 'बाजार' },
];

export default function Schemes({ language = 'hi' }) {
  const [category, setCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const isBho = language === 'bho';

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setErrorMsg('');
      try {
        const res = await fetchSchemes({ category, q: searchTerm });
        if (active) setData(res);
      } catch (err) {
        if (active) setErrorMsg(err.message || 'योजनाओं की जानकारी लोड नहीं हो सकी।');
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [category, searchTerm]);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="rounded-2xl border border-emerald-200 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-emerald-950">
              {isBho ? 'प्रमुख सरकारी खेती योजना' : 'प्रमुख सरकारी कृषि योजनाएं'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {isBho
                ? 'सरकारी वेबसाइट आ जांच तारीख के साथे सत्यापित कृषि योजना जानकारी।'
                : 'आधिकारिक सरकारी लिंक और अंतिम सत्यापन तिथि के साथ प्रमाणित योजना जानकारी।'}
            </p>
          </div>
          {data?.lastCatalogReview && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">
              <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Last verified: {data.lastCatalogReview}</span>
            </span>
          )}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={isBho ? 'योजना खोजीं (जइसे: PM-KISAN, बीमा, KCC)' : 'योजना खोजें (जैसे: PM-KISAN, बीमा, KCC, सिंचाई)'}
            className="w-full rounded-xl border border-emerald-300 bg-emerald-50/30 py-2.5 pl-9 pr-3 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                category === cat.id
                  ? 'bg-emerald-700 text-white'
                  : 'border border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
              }`}
            >
              {isBho ? cat.bho : cat.hi}
            </button>
          ))}
        </div>

        {data?.disclaimer && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
            <strong>अस्वीकरण:</strong> {isBho ? data.disclaimer.bho : data.disclaimer.hi}
          </div>
        )}
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-white py-10 text-sm font-medium text-emerald-900">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-700" aria-hidden="true" />
          <span>{isBho ? 'योजना लोड हो रहल बा...' : 'योजनाएं लोड हो रही हैं...'}</span>
        </div>
      )}

      {!loading && errorMsg && (
        <div role="alert" className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!loading && !errorMsg && data?.schemes?.length === 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center text-sm text-slate-600">
          {isBho
            ? 'खोज से मेल खाए वाला कवनो योजना ना मिलल। कृपया दोसर शब्द आज़माईं।'
            : 'खोज से मेल खाने वाली कोई योजना नहीं मिली। कृपया दूसरा शब्द आज़माएं।'}
        </div>
      )}

      {!loading && !errorMsg && data?.schemes?.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {data.schemes.map((scheme) => (
            <article
              key={scheme.id}
              className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                      <Landmark className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-emerald-950">
                        {isBho ? scheme.title.bho : scheme.title.hi}
                      </h2>
                      <p className="text-xs text-slate-500">{scheme.title.en}</p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                    {scheme.shortName}
                  </span>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {isBho ? scheme.summary.bho : scheme.summary.hi}
                </p>

                <div className="rounded-xl bg-emerald-50/60 p-3 text-xs text-slate-700 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-950">
                    <FileText className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    <span>{isBho ? 'जरूरी कागजात:' : 'आवश्यक दस्तावेज़:'}</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-0.5">
                    {scheme.requiredDocuments.map((doc) => (
                      <li key={doc}>{doc}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    <span>{scheme.helpline}</span>
                  </span>
                  <span>स्रोत: {scheme.eligibilitySource}</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-emerald-100 pt-3">
                <span className="text-[11px] text-slate-500">
                  Verified: {scheme.lastVerified}
                </span>
                <a
                  href={scheme.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <span>{isBho ? 'सरकारी वेबसाइट देखीं' : 'आधिकारिक पोर्टल देखें'}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
