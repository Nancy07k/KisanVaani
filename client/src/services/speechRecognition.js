export function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') {
    return null;
  }
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function getSpeechRecognitionSupport(language = 'hi') {
  const Constructor = getSpeechRecognitionConstructor();
  if (!Constructor) {
    return {
      supported: false,
      recognitionLang: null,
      isBhojpuriFallback: false,
      note: {
        hi: 'इस ब्राउज़र में वॉइस टाइपिंग (माइक) उपलब्ध नहीं है। कृपया नीचे अपना सवाल लिखकर पूछें। (Chrome या Edge में बेहतर काम करता है)',
        bho: 'एह ब्राउज़र में माइक से बोले के सुविधा नइखे। कृपया नीचे टाइप क के सवाल पूछीं।',
      },
    };
  }

  if (language === 'bho') {
    return {
      supported: true,
      recognitionLang: 'hi-IN',
      isBhojpuriFallback: true,
      note: {
        hi: 'भोजपुरी के लिए ब्राउज़र हिंदी (hi-IN) आवाज़ पहचान का उपयोग करता है; क्षेत्रीय शब्दों में ज़रूरत हो तो भेजने से पहले टेक्स्ट सुधार लें।',
        bho: 'भोजपुरी बोले पर ब्राउज़र हिंदी (hi-IN) पहचान इस्तेमाल करेला। भेजे से पहिले लिखल शब्द एक बेर देख आ सुधार लीं।',
      },
    };
  }

  return {
    supported: true,
    recognitionLang: 'hi-IN',
    isBhojpuriFallback: false,
    note: {
      hi: 'माइक दबाकर साफ हिंदी में बोलें। बोलने के बाद आप लिखा हुआ सवाल देख और सुधार सकते हैं।',
      bho: 'माइक दबा के साफ बोलीं। बोले के बाद रउआ लिखल सवाल सुधार सकेनी।',
    },
  };
}

export function mapSpeechError(errorCode, language = 'hi') {
  const isBho = language === 'bho';

  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return isBho
        ? 'माइक के अनुमति नइखे मिलल। ब्राउज़र सेटिंग में माइक चालू करीं भा नीचे सवाल लिख के भेजीं।'
        : 'माइक्रोफोन की अनुमति नहीं मिली। ब्राउज़र में माइक अनुमति दें या नीचे सवाल लिखकर भेजें।';
    case 'no-speech':
      return isBho
        ? 'कवनो आवाज ना सुनाइल। कृपया माइक के नजदीक साफ बोलीं भा लिख के पूछीं।'
        : 'कोई आवाज़ सुनाई नहीं दी। कृपया माइक के पास साफ बोलें या नीचे लिखकर पूछें।';
    case 'audio-capture':
      return isBho
        ? 'डिवाइस में माइक ना मिलल भा व्यस्त बा। कृपया टाइप क के सवाल पूछीं।'
        : 'डिवाइस पर माइक्रोफोन नहीं मिला या उपलब्ध नहीं है। कृपया नीचे टाइप करके पूछें।';
    case 'network':
      return isBho
        ? 'वॉइस सेवा में नेटवर्क दिक्कत बा। रउआ सीधे नीचे सवाल टाइप क के भेज सकेनी।'
        : 'वॉइस पहचान के लिए नेटवर्क समस्या आई। आप नीचे अपना सवाल टाइप करके भेज सकते हैं।';
    default:
      return isBho
        ? 'आवाज पहचाने में दिक्कत आइल। दुबारा कोशिश करीं भा टाइप क के पूछीं।'
        : 'आवाज़ पहचानने में समस्या आई। कृपया फिर कोशिश करें या नीचे टाइप करें।';
  }
}

export function createSpeechRecognitionSession({
  language = 'hi',
  onStart,
  onTranscript,
  onError,
  onEnd,
}) {
  const Constructor = getSpeechRecognitionConstructor();
  if (!Constructor) {
    throw new Error('SpeechRecognition API is not supported in this browser.');
  }

  const recognition = new Constructor();
  recognition.lang = 'hi-IN';
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    onStart?.();
  };

  recognition.onresult = (event) => {
    let finalText = '';
    let interimText = '';

    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const piece = event.results[i][0]?.transcript || '';
      if (event.results[i].isFinal) {
        finalText += piece;
      } else {
        interimText += piece;
      }
    }

    onTranscript?.({
      finalText: finalText.trim(),
      interimText: interimText.trim(),
    });
  };

  recognition.onerror = (event) => {
    if (event.error === 'aborted') {
      return;
    }
    onError?.({
      code: event.error,
      message: mapSpeechError(event.error, language),
    });
  };

  recognition.onend = () => {
    onEnd?.();
  };

  return {
    start: () => recognition.start(),
    stop: () => recognition.stop(),
    abort: () => recognition.abort(),
  };
}
