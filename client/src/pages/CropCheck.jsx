import ImageUpload from '../components/ImageUpload';

export default function CropCheck({
  language,
  speechSynthesisState,
  activeSpeakingId,
  spokenIds,
  onPlayText,
  onStopSpeaking,
}) {
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <ImageUpload
        language={language}
        speechSynthesisState={speechSynthesisState}
        activeSpeakingId={activeSpeakingId}
        spokenIds={spokenIds}
        onPlayText={onPlayText}
        onStopSpeaking={onStopSpeaking}
      />
    </div>
  );
}
