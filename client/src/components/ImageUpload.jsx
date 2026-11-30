import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { analyzeCrop } from '../services/api';
import VoiceControls from './VoiceControls';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function ImageUpload({
  language = 'hi',
  speechSynthesisState,
  activeSpeakingId,
  spokenIds,
  onPlayText,
  onStopSpeaking,
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [cropName, setCropName] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('empty'); // empty | selected | uploading | result | error
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);

  const isBho = language === 'bho';

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChosen = (file) => {
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setSelectedFile(null);
      setPreviewUrl('');
      setResult(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setStatus('error');
      setErrorMsg(
        isBho
          ? 'कृपया खाली JPG, PNG भा WebP फोटो अपलोड करीं।'
          : 'कृपया केवल JPG, PNG या WebP फसल की फोटो ही चुनें।'
      );
      return;
    }

    if (file.size > MAX_BYTES) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setSelectedFile(null);
      setPreviewUrl('');
      setResult(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setStatus('error');
      setErrorMsg(
        isBho
          ? 'फोटो के साइज 5 MB से कम होखे के चाहीं।'
          : 'फोटो का आकार 5 MB से अधिक है। कृपया 5 MB से छोटी फोटो चुनें।'
      );
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setErrorMsg('');
    setStatus('selected');
  };

  const handleClear = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    setResult(null);
    setErrorMsg('');
    setStatus('empty');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;

    setStatus('uploading');
    setErrorMsg('');

    try {
      const data = await analyzeCrop({
        file: selectedFile,
        cropName,
        notes,
        language,
      });
      setResult(data);
      setStatus('result');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.message || 'फोटो विश्लेषण पूरा नहीं हो सका।');
    }
  };

  const cropResultId = 'crop-analysis-result';

  return (
    <div className="rounded-2xl border border-emerald-200 bg-white p-4 sm:p-6 shadow-sm space-y-5">
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-emerald-950">
          {isBho ? 'फसल पत्ता जांच (AI फोटो सहायता)' : 'फसल लक्षण जांच (AI फोटो सहायता)'}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {isBho
            ? 'दिन के उजाला में एक पत्ता भा पौधा के साफ फोटो अपलोड करीं। ई केवल संभावित लक्षण बतावेला।'
            : 'दिन के उजाले में प्रभावित पत्ते या पौधे की स्पष्ट फोटो अपलोड करें। यह केवल संभावित लक्षण बताता है, पक्का निदान नहीं।'}
        </p>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-900">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
        <p>
          {isBho
            ? 'गोपनीयता: रउआ के फोटो खाली जांच खातिर सर्वर मेमोरी में देखल जाला आ डेटाबेस भा डिस्क में सेव ना होला।'
            : 'गोपनीयता सूचना: आपकी अपलोड की गई फोटो केवल विश्लेषण के समय मेमोरी में प्रोसेस होती है और सर्वर पर सेव नहीं की जाती।'}
        </p>
      </div>

      <form onSubmit={handleAnalyze} className="space-y-4">
        {!previewUrl ? (
          <label
            htmlFor="crop-image-input"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFileChosen(e.dataTransfer.files?.[0]);
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-10 text-center transition-colors ${
              isDragging
                ? 'border-emerald-600 bg-emerald-100/70'
                : 'border-emerald-300 bg-emerald-50/40 hover:border-emerald-500 hover:bg-emerald-50'
            }`}
          >
            <UploadCloud className="h-10 w-10 text-emerald-700" aria-hidden="true" />
            <span className="mt-2 text-sm font-semibold text-emerald-950">
              {isBho ? 'फसल के फोटो चुने भा खींच के राखे खातिर इहाँ क्लिक करीं' : 'फसल की फोटो चुनने या ड्रॉप करने के लिए यहाँ क्लिक करें'}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              JPG, PNG, WebP • Max 5 MB
            </span>
            <input
              ref={fileInputRef}
              id="crop-image-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleFileChosen(e.target.files?.[0])}
              className="sr-only"
            />
          </label>
        ) : (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/30 p-3">
            <div className="relative overflow-hidden rounded-xl bg-slate-900/5">
              <img
                src={previewUrl}
                alt="Selected crop preview"
                className="mx-auto max-h-72 w-auto rounded-xl object-contain"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                {selectedFile?.name} ({((selectedFile?.size || 0) / 1024).toFixed(0)} KB)
              </span>
              <button
                type="button"
                onClick={handleClear}
                disabled={status === 'uploading'}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{isBho ? 'हटाईं' : 'फोटो हटाएं'}</span>
              </button>
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="crop-name-input" className="block text-xs font-semibold text-emerald-950">
              {isBho ? 'फसल के नाम (वैकल्पिक)' : 'फसल का नाम (वैकल्पिक)'}
            </label>
            <input
              id="crop-name-input"
              type="text"
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              maxLength={80}
              placeholder={isBho ? 'जइसे: धान, गेहूँ, टमाटर' : 'जैसे: गेहूं, धान, टमाटर, आलू'}
              className="mt-1 w-full rounded-xl border border-emerald-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>
          <div>
            <label htmlFor="crop-notes-input" className="block text-xs font-semibold text-emerald-950">
              {isBho ? 'लक्षण कब से बा? (वैकल्पिक)' : 'लक्षण कब से दिख रहे हैं? (वैकल्पिक)'}
            </label>
            <input
              id="crop-notes-input"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={500}
              placeholder={isBho ? 'जइसे: 4 दिन से पत्ता पियर हो रहल बा' : 'जैसे: 4 दिन से पत्तियों पर भूरे धब्बे हैं'}
              className="mt-1 w-full rounded-xl border border-emerald-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={!selectedFile || status === 'uploading'}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-emerald-400"
        >
          {status === 'uploading' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{isBho ? 'फोटो जांच हो रहल बा...' : 'फोटो की जांच हो रही है...'}</span>
            </>
          ) : (
            <>
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>{isBho ? 'फसल लक्षण जांचीं' : 'संभावित लक्षण जांचें'}</span>
            </>
          )}
        </button>
      </form>

      {status === 'error' && errorMsg && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {result && status === 'result' && (
        <div className="space-y-3 rounded-2xl border border-emerald-300 bg-emerald-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-950">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span>{isBho ? 'AI संभावित लक्षण रिपोर्ट' : 'AI संभावित लक्षण विश्लेषण'}</span>
            </div>
            <VoiceControls
              isSupported={speechSynthesisState.available}
              isSpeaking={activeSpeakingId === cropResultId}
              hasSpokenOnce={spokenIds.has(cropResultId)}
              language={language}
              statusNote={speechSynthesisState.voiceName ? null : speechSynthesisState.note}
              onPlay={() => onPlayText(cropResultId, result.analysis)}
              onStop={onStopSpeaking}
            />
          </div>

          <p className="whitespace-pre-wrap text-sm sm:text-base leading-relaxed text-slate-900">
            {result.analysis}
          </p>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
            <strong>सावधानी:</strong> {result.disclaimer}
          </div>
        </div>
      )}
    </div>
  );
}
