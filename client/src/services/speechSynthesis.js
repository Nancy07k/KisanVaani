export function isSpeechSynthesisSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function getAvailableVoices() {
  if (!isSpeechSynthesisSupported()) {
    return [];
  }
  return window.speechSynthesis.getVoices() || [];
}

export function selectBestVoice(voices, language = 'hi') {
  if (!Array.isArray(voices) || voices.length === 0) {
    return null;
  }

  const normalized = (v) => (v.lang || '').toLowerCase();

  // Exact Hindi-India voice first
  const hiIn = voices.find((v) => normalized(v) === 'hi-in');
  if (hiIn) return hiIn;

  // Any Hindi voice (e.g. hi)
  const hiAny = voices.find((v) => normalized(v).startsWith('hi'));
  if (hiAny) return hiAny;

  // For Bhojpuri, check if OS exposes a bho voice
  if (language === 'bho') {
    const bhoVoice = voices.find((v) => normalized(v).startsWith('bho'));
    if (bhoVoice) return bhoVoice;
  }

  return null;
}

export function getSpeechSynthesisStatus(language = 'hi') {
  if (!isSpeechSynthesisSupported()) {
    return {
      supported: false,
      available: false,
      voiceName: null,
      note:
        language === 'bho'
          ? 'एह ब्राउज़र में आवाज से पढ़े के सुविधा उपलब्ध नइखे। रउआ जवाब पढ़ सकेनी।'
          : 'इस ब्राउज़र में बोलकर सुनाने की सुविधा उपलब्ध नहीं है। आप उत्तर स्क्रीन पर पढ़ सकते हैं।',
    };
  }

  const voices = getAvailableVoices();
  const voice = selectBestVoice(voices, language);

  if (!voice) {
    return {
      supported: true,
      available: voices.length === 0, // Voices sometimes load asynchronously on first speak
      voiceName: null,
      note:
        voices.length === 0
          ? language === 'bho'
            ? 'हिंदी आवाज लोड हो रहल बा — सुनला पर दिक्कत होखे त जवाब पढ़ीं।'
            : 'आवाज़ें लोड हो रही हैं — ऑडियो न चले तो उत्तर पढ़ सकते हैं।'
          : language === 'bho'
            ? 'एह डिवाइस पर हिंदी/भोजपुरी आवाज उपलब्ध नइखे। कृपया लिखल जवाब पढ़ीं।'
            : 'इस डिवाइस पर हिंदी आवाज़ (Voice) इंस्टॉल नहीं है। कृपया लिखा हुआ उत्तर पढ़ें।',
    };
  }

  return {
    supported: true,
    available: true,
    voiceName: voice.name,
    note:
      language === 'bho'
        ? `आवाज़: ${voice.name} (हिंदी आवाज से पढ़ल जाई — प्राकृतिक भोजपुरी उच्चारण डिवाइस पर निर्भर करेला)`
        : `आवाज़ तैयार है: ${voice.name}`,
  };
}

export function stopSpeaking() {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakText({ text, language = 'hi', onStart, onEnd, onError }) {
  if (!isSpeechSynthesisSupported()) {
    onError?.('Speech synthesis is not supported in this browser.');
    return false;
  }

  const cleanText = String(text || '')
    .replace(/[*#_`>-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanText) {
    return false;
  }

  window.speechSynthesis.cancel();

  const voices = getAvailableVoices();
  const voice = selectBestVoice(voices, language);

  const utterance = new window.SpeechSynthesisUtterance(cleanText);
  utterance.lang = 'hi-IN';
  if (voice) {
    utterance.voice = voice;
  }
  utterance.rate = 0.95;
  utterance.pitch = 1;

  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = (event) => {
    if (event.error === 'canceled' || event.error === 'interrupted') {
      onEnd?.();
      return;
    }
    onError?.(event.error || 'playback-error');
  };

  window.speechSynthesis.speak(utterance);
  return true;
}

export function subscribeVoicesChanged(callback) {
  if (!isSpeechSynthesisSupported()) {
    return () => {};
  }
  window.speechSynthesis.addEventListener('voiceschanged', callback);
  return () => {
    window.speechSynthesis.removeEventListener('voiceschanged', callback);
  };
}
