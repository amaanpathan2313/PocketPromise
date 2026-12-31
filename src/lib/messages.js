/**
 * Multilingual, relationship-aware reminder message templates for PocketPromise (Hindi, English, Marathi).
 */

export const RELATIONSHIP_OPTIONS = [
  { id: 'friend', labelKey: 'relationship.friend' },
  { id: 'family', labelKey: 'relationship.family' },
  { id: 'colleague', labelKey: 'relationship.colleague' },
  { id: 'client', labelKey: 'relationship.client' },
  { id: 'neighbor', labelKey: 'relationship.neighbor' },
];

const RELATIONSHIP_GREETINGS = {
  hi: {
    friend: (name) => `नमस्ते ${name} दोस्त,\n\nउम्मीद है आप बढ़िया होंगे!`,
    family: (name) => `नमस्ते ${name} जी,\n\nआशा है घर पर सभी कुशल-मंगल होंगे।`,
    colleague: (name) => `नमस्ते ${name} जी,\n\nआशा है आपका काम अच्छा चल रहा होगा।`,
    client: (name, lender) => `प्रिय ${name} जी,\n\n${lender} की ओर से नमस्कार। आशा है आपका व्यवसाय उत्तम चल रहा है।`,
    neighbor: (name) => `नमस्ते ${name} जी,\n\nआशा है आप और आपका परिवार स्वस्थ होंगे।`,
  },
  en: {
    friend: (name) => `Hey ${name},\n\nHope you're doing great!`,
    family: (name) => `Warm regards ${name},\n\nHope everyone at home is doing well.`,
    colleague: (name) => `Hi ${name},\n\nHope your week at work is going smoothly.`,
    client: (name, lender) => `Dear ${name},\n\nGreetings from ${lender}. Hope business is going well.`,
    neighbor: (name) => `Hello ${name},\n\nHope everything is going well for you and your family!`,
  },
  mr: {
    friend: (name) => `नमस्कार ${name},\n\nआशा आहे आपण मजेत असाल!`,
    family: (name) => `सस्नेह नमस्कार ${name},\n\nघरी सर्वजण आनंदात आणि सुखरूप असतील अशी आशा आहे.`,
    colleague: (name) => `नमस्कार ${name},\n\nतुमचे कामकाज सुरळीत सुरू असेल अशी आशा आहे.`,
    client: (name, lender) => `प्रिय ${name},\n\n${lender} कडून सस्नेह नमस्कार. तुमचा व्यवसाय उत्तम सुरू असेल अशी आशा आहे.`,
    neighbor: (name) => `नमस्कार ${name},\n\nतुम्ही आणि तुमचे कुटुंब सुखरूप असाल अशी आशा आहे.`,
  },
};

export function getRelationshipGreeting(langCode = 'en', relationship = 'friend', borrowerName = '', lenderName = '') {
  const langMap = RELATIONSHIP_GREETINGS[langCode] || RELATIONSHIP_GREETINGS.en;
  const builder = langMap[relationship] || langMap.friend;
  return builder(borrowerName, lenderName);
}

const templates = [
  // Hindi (Pure Devanagari)
  {
    lang: 'hi',
    label: 'हिंदी',
    subject: (_borrowerName, amount, lenderName) =>
      `स्मरणपत्र: ${lenderName} को ₹${amount} लौटाने के संबंध में`,
    body: (borrowerName, amount, lenderName, relationship = 'friend') =>
`${getRelationshipGreeting('hi', relationship, borrowerName, lenderName)}

यह आपको विनम्रतापूर्वक याद दिलाने के लिए है कि आपने ${lenderName} से ₹${amount} लिए थे, जिनकी तय वापसी तिथि पूरी हो चुकी है।

कृपया हमें सूचित करें कि आप यह राशि कब तक वापस कर पाएंगे। यदि आपने राशि पहले ही भेज दी है, तो कृपया पुष्टि कर दें।

धन्यवाद,
${lenderName}
(PocketPromise द्वारा भेजा गया रिमाइंडर)`,
    sms: (borrowerName, amount, lenderName) =>
      `नमस्ते ${borrowerName}, कृपया ${lenderName} को ₹${amount} जल्द वापस करें। - PocketPromise`,
  },

  // English
  {
    lang: 'en',
    label: 'English',
    subject: (_borrowerName, amount, lenderName) =>
      `Reminder: ₹${amount} due to ${lenderName}`,
    body: (borrowerName, amount, lenderName, relationship = 'friend') =>
`${getRelationshipGreeting('en', relationship, borrowerName, lenderName)}

This is a courtesy reminder regarding the loan of ₹${amount} borrowed from ${lenderName}.

According to your agreement, the promised payback date has passed. Could you please confirm when you will be able to complete this transfer?

Thank you for your cooperation!

Best regards,
${lenderName}
(Reminder via PocketPromise)`,
    sms: (borrowerName, amount, lenderName) =>
      `Hello ${borrowerName}, you owe ₹${amount} to ${lenderName}. Please settle the balance as promised. - PocketPromise`,
  },

  // Marathi (Pure Devanagari)
  {
    lang: 'mr',
    label: 'मराठी',
    subject: (_borrowerName, amount, lenderName) =>
      `स्मरणपत्र: ${lenderName} ला ₹${amount} परत करा`,
    body: (borrowerName, amount, lenderName, relationship = 'friend') =>
`${getRelationshipGreeting('mr', relationship, borrowerName, lenderName)}

तुम्ही ${lenderName} कडून घेतलेले ₹${amount} रुपये परत करण्याची मुदत संपली आहे. तुम्ही वचन दिले होते की तुम्ही वेळेवर पैसे परत कराल.

कृपया लवकरात लवकर रक्कम पाठवून सहकार्य करा. जर तुम्ही रक्कम आधीच पाठवली असेल, तर कृपया कळवा.

धन्यवाद!
${lenderName}
(PocketPromise द्वारे पाठवलेले स्मरणपत्र)`,
    sms: (borrowerName, amount, lenderName) =>
      `नमस्कार ${borrowerName}, कृपया ${lenderName} ला ₹${amount} परत करा. - PocketPromise`,
  },
];

export function getTemplate(index = 0) {
  return templates[index % templates.length];
}

export function getTemplateByLanguage(langCode = 'en') {
  return templates.find((t) => t.lang === langCode) || templates[1];
}

export function getNextLanguageIndex(currentIndex = 0) {
  return (currentIndex + 1) % templates.length;
}

export default templates;
