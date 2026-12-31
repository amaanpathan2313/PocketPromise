/**
 * Multilingual reminder message templates for PocketPromise (Hindi, English, Marathi).
 */

const templates = [
  // Hindi (Pure Devanagari)
  {
    lang: 'hi',
    label: 'हिंदी',
    subject: (_borrowerName, amount, lenderName) =>
      `स्मरणपत्र: ${lenderName} को ₹${amount} लौटाने के संबंध में`,
    body: (borrowerName, amount, lenderName) =>
`नमस्ते ${borrowerName},

आशा है आप स्वस्थ और कुशल होंगे।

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
    body: (borrowerName, amount, lenderName) =>
`Hello ${borrowerName},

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
    body: (borrowerName, amount, lenderName) =>
`नमस्कार ${borrowerName},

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
