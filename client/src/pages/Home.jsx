import { ShieldCheck } from 'lucide-react';
import ChatWindow from '../components/ChatWindow';
import HistorySidebar from '../components/HistorySidebar';
import LanguageSelector from '../components/LanguageSelector';
import VoiceAssistant from '../components/VoiceAssistant';
import { UI_COPY } from '../utils/translations';

export default function Home({
  language,
  onChangeLanguage,
  draftText,
  onChangeDraft,
  messages,
  isSending,
  chatError,
  onSendMessage,
  onRetryLast,
  speechState,
  speechSynthesisState,
  activeSpeakingId,
  spokenIds,
  onPlayMessage,
  onStopSpeaking,
  includeWeatherContext,
  weatherData,
  onToggleWeatherContext,
  persistenceAvailable,
  conversations,
  activeConversationId,
  onSelectConversation,
  onDeleteConversation,
  onNewChat,
}) {
  const copy = UI_COPY[language] || UI_COPY.hi;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-800 to-emerald-700 p-5 text-white shadow-sm">
        <h1 className="text-xl sm:text-2xl font-bold">{copy.heroTitle}</h1>
        <p className="mt-1 text-sm text-emerald-100">{copy.heroSubtitle}</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <LanguageSelector language={language} onChangeLanguage={onChangeLanguage} />

          <ChatWindow
            messages={messages}
            isWaiting={isSending}
            error={chatError}
            onRetryLast={onRetryLast}
            onSelectSample={(sample) => onSendMessage(sample)}
            language={language}
            speechSynthesisState={speechSynthesisState}
            activeSpeakingId={activeSpeakingId}
            spokenIds={spokenIds}
            onPlayMessage={onPlayMessage}
            onStopSpeaking={onStopSpeaking}
          />

          <VoiceAssistant
            language={language}
            draftText={draftText}
            onChangeDraft={onChangeDraft}
            onSend={onSendMessage}
            isSending={isSending}
            speechState={speechState}
            includeWeatherContext={includeWeatherContext}
            hasWeatherData={Boolean(weatherData)}
            onToggleWeatherContext={onToggleWeatherContext}
          />
        </div>

        <div className="space-y-5 lg:col-span-4">
          <HistorySidebar
            language={language}
            persistenceAvailable={persistenceAvailable}
            conversations={conversations}
            activeConversationId={activeConversationId}
            onSelectConversation={onSelectConversation}
            onDeleteConversation={onDeleteConversation}
            onNewChat={onNewChat}
          />

          <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
            <div className="flex items-start gap-2.5 text-xs text-slate-700">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
              <p>{copy.safetyNote}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
