const LAST_VERIFIED_DATE = '2026-11-27';

const SCHEMES_CATALOG = [
  {
    id: 'pm-kisan',
    shortName: 'PM-KISAN',
    category: 'income-support',
    title: {
      hi: 'प्रधानमंत्री किसान सम्मान निधि (PM-KISAN)',
      bho: 'प्रधानमंत्री किसान सम्मान निधि (PM-KISAN)',
      en: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
    },
    summary: {
      hi: 'पात्र किसान परिवारों को खेती की जरूरतों के लिए हर साल ₹6,000 की आर्थिक सहायता तीन समान किस्तों (₹2,000 प्रत्येक) में सीधे बैंक खाते (DBT) में दी जाती है।',
      bho: 'पात्र किसान परिवार के खेती के काम खातिर सालाना ₹6,000 के मदद तीन किस्त (₹2,000 हर किस्त) में सीधे बैंक खाता में मिलेला।',
      en: 'Direct income support of ₹6,000 per year in three equal ₹2,000 installments for eligible landholding farmer families.',
    },
    eligibilitySource: 'Ministry of Agriculture & Farmers Welfare (PM-KISAN Operational Guidelines)',
    requiredDocuments: ['आधार कार्ड (Aadhaar)', 'भूमि स्वामित्व कागजात (Land Records)', 'बैंक खाता (DBT / Aadhaar seeded)', 'मोबाइल नंबर (e-KYC हेतु)'],
    officialUrl: 'https://pmkisan.gov.in/',
    helpline: '155261 / 011-24300606',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'pmfby',
    shortName: 'PMFBY',
    category: 'crop-insurance',
    title: {
      hi: 'प्रधानमंत्री फसल बीमा योजना (PMFBY)',
      bho: 'प्रधानमंत्री फसल बीमा योजना (PMFBY)',
      en: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
    },
    summary: {
      hi: 'सूखा, बाढ़, ओलावृष्टि, कीट या रोग जैसी प्राकृतिक आपदाओं से फसल नुकसान होने पर किसानों को बीमा सुरक्षा और आर्थिक भरपाई प्रदान करती है।',
      bho: 'सुखाड़, बाढ़, ओला, कीड़ा भा रोग से फसल खराब होखला पर किसान के बीमा सुरक्षा आ मुआवजा मिलेला।',
      en: 'Crop insurance against natural calamities, pests, and diseases from sowing to post-harvest stages.',
    },
    eligibilitySource: 'Department of Agriculture & Farmers Welfare (PMFBY Portal)',
    requiredDocuments: ['आधार कार्ड', 'बैंक पासबुक', 'खसरा/खतौनी या बटाई प्रमाणपत्र', 'बुवाई प्रमाणपत्र (यदि आवश्यक हो)'],
    officialUrl: 'https://pmfby.gov.in/',
    helpline: '14447',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'kcc',
    shortName: 'KCC',
    category: 'credit',
    title: {
      hi: 'किसान क्रेडिट कार्ड (KCC)',
      bho: 'किसान क्रेडिट कार्ड (KCC)',
      en: 'Kisan Credit Card (KCC)',
    },
    summary: {
      hi: 'किसानों को बीज, खाद, कीटनाशक और कृषि कार्यों के लिए कम ब्याज दर पर समय पर अल्पकालिक कृषि ऋण उपलब्ध कराता है।',
      bho: 'किसान लोग के बिया, खाद, दवाई आ खेती खातिर कम ब्याज पर समय से कर्ज मिले के सुविधा देला।',
      en: 'Timely institutional credit at subsidized interest rates for seeds, fertilizers, and farm inputs.',
    },
    eligibilitySource: 'Reserve Bank of India / Ministry of Agriculture KCC Guidelines',
    requiredDocuments: ['आधार कार्ड / पहचान पत्र', 'भूमि दस्तावेज', 'पासपोर्ट साइज फोटो', 'बैंक आवेदन फॉर्म'],
    officialUrl: 'https://www.myscheme.gov.in/schemes/kcc',
    helpline: 'नजदीकी राष्ट्रीयकृत/ग्रामीण बैंक शाखा',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'soil-health-card',
    shortName: 'SHC',
    category: 'soil-health',
    title: {
      hi: 'मृदा स्वास्थ्य कार्ड योजना (Soil Health Card)',
      bho: 'मृदा स्वास्थ्य कार्ड योजना (माटी जांच)',
      en: 'Soil Health Card Scheme',
    },
    summary: {
      hi: 'खेत की मिट्टी की जांच कर पोषक तत्वों की स्थिति बताती है और संतुलित खाद व उर्वरक उपयोग की सिफारिश देती है।',
      bho: 'खेत के माटी के जांच क के पोषक तत्व के हाल बतावेला आ सही मात्रा में खाद डाले के सलाह देला।',
      en: 'Provides field-specific soil nutrient status and balanced fertilizer recommendations.',
    },
    eligibilitySource: 'Soil Health & Fertility Portal, Govt. of India',
    requiredDocuments: ['आधार / किसान पहचान', 'खेत का खसरा नंबर व लोकेशन', 'मोबाइल नंबर'],
    officialUrl: 'https://soilhealth.dac.gov.in/',
    helpline: '1800-180-1551 (Kisan Call Centre)',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'pkvy',
    shortName: 'PKVY',
    category: 'organic-farming',
    title: {
      hi: 'परंपरागत कृषि विकास योजना (PKVY)',
      bho: 'परंपरागत कृषि विकास योजना (जैविक खेती)',
      en: 'Paramparagat Krishi Vikas Yojana (PKVY)',
    },
    summary: {
      hi: 'क्लस्टर आधारित जैविक खेती को बढ़ावा देती है और जैविक इनपुट, प्रशिक्षण व प्रमाणीकरण के लिए सहायता प्रदान करती है।',
      bho: 'समूह बना के जैविक खेती करे खातिर ट्रेनिंग, जैविक खाद आ सर्टिफिकेट में मदद देला।',
      en: 'Supports cluster-based organic farming, certification, and bio-input adoption.',
    },
    eligibilitySource: 'Jaivik Kheti / Department of Agriculture & Farmers Welfare',
    requiredDocuments: ['आधार कार्ड', 'भूमि विवरण', 'किसान समूह / क्लस्टर पंजीकरण', 'बैंक खाता'],
    officialUrl: 'https://dmsouthwest.delhi.gov.in/scheme/paramparagat-krishi-vikas-yojana-pkvy/',
    helpline: '1800-180-1551',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'pmksy',
    shortName: 'PMKSY',
    category: 'irrigation',
    title: {
      hi: 'प्रधानमंत्री कृषि सिंचाई योजना (Per Drop More Crop)',
      bho: 'प्रधानमंत्री कृषि सिंचाई योजना (टपक/फव्वारा सिंचाई)',
      en: 'Pradhan Mantri Krishi Sinchayee Yojana (PMKSY)',
    },
    summary: {
      hi: 'ड्रिप (टपक) और स्प्रिंकलर (फव्वारा) सिंचाई सिस्टम लगाने के लिए अनुदान देकर पानी की बचत और पैदावार बढ़ाने में मदद करती है।',
      bho: 'खेत में ड्रिप आ फव्वारा सिंचाई लगावे पर सरकारी मदद (सब्सिडी) मिलेला जेसे कम पानी में बढ़िया फसल होखे।',
      en: 'Promotes water-use efficiency through subsidies on drip and sprinkler micro-irrigation systems.',
    },
    eligibilitySource: 'Department of Agriculture & Farmers Welfare (PMKSY)',
    requiredDocuments: ['आधार कार्ड', 'भूमि स्वामित्व प्रमाण', 'बैंक पासबुक', 'राज्य कृषि पोर्टल पंजीकरण'],
    officialUrl: 'https://pmksy.gov.in/',
    helpline: 'राज्य कृषि/उद्यान विभाग पोर्टल',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'enam',
    shortName: 'e-NAM',
    category: 'market',
    title: {
      hi: 'राष्ट्रीय कृषि बाजार (e-NAM)',
      bho: 'राष्ट्रीय कृषि बाजार (e-NAM ऑनलाइन मंडी)',
      en: 'National Agriculture Market (e-NAM)',
    },
    summary: {
      hi: 'देश की मंडियों को डिजिटल प्लेटफॉर्म से जोड़ता है ताकि किसानों को अपनी उपज की पारदर्शी नीलामी और बेहतर दाम मिल सकें।',
      bho: 'देश भर के मंडी के ऑनलाइन जोड़ के किसान के फसल के साफ-सुथरा बोली आ सही दाम दिलावे में मदद करेला।',
      en: 'Pan-India electronic trading portal connecting APMC mandis for transparent price discovery.',
    },
    eligibilitySource: 'Small Farmers Agribusiness Consortium (SFAC) / e-NAM',
    requiredDocuments: ['आधार कार्ड / पहचान पत्र', 'बैंक खाता विवरण (IFSC सहित)', 'मोबाइल नंबर'],
    officialUrl: 'https://www.enam.gov.in/web/',
    helpline: '1800-270-0224',
    lastVerified: LAST_VERIFIED_DATE,
  },
];

export function getCuratedSchemes({ category, q } = {}) {
  let items = SCHEMES_CATALOG;

  if (category && category !== 'all') {
    items = items.filter((scheme) => scheme.category === category);
  }

  if (q && q.trim()) {
    const query = q.trim().toLowerCase();
    items = items.filter((scheme) => {
      const searchable = [
        scheme.shortName,
        scheme.title.hi,
        scheme.title.bho,
        scheme.title.en,
        scheme.summary.hi,
        scheme.summary.bho,
        scheme.summary.en,
        scheme.category,
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(query);
    });
  }

  return {
    schemes: items,
    total: items.length,
    lastCatalogReview: LAST_VERIFIED_DATE,
    disclaimer: {
      hi: 'योजनाओं की पात्रता, किस्त और नियम समय-समय पर बदल सकते हैं। आवेदन करने से पहले नीचे दिए गए आधिकारिक सरकारी पोर्टल या नजदीकी CSC/कृषि कार्यालय से ताज़ा जानकारी की पुष्टि जरूर करें।',
      bho: 'योजना के नियम आ पात्रता समय पर बदल सकेला। आवेदन करे से पहिले नीचे दिहल सरकारी वेबसाइट भा नजदीकी कृषि कार्यालय से पक्का जानकारी जरूर ले लीं।',
      en: 'Scheme rules, eligibility, and deadlines may change. Always verify latest terms on the official government portal before applying.',
    },
    updateProcess:
      'Catalog entries are reviewed manually against official .gov.in portals; each entry records its source and lastVerified date.',
  };
}
