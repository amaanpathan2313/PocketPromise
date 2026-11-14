/**
 * Multilingual reminder message templates for PocketPromise.
 * Default includes Hinglish / Hindi friendly peer reminder.
 */

const templates = [
  // Hindi / Hinglish (Bhai / Didi friendly reminder)
  {
    lang: 'hi',
    label: 'हिंदी / Hinglish (Bhai/Didi)',
    subject: (_borrowerName, amount, _lenderName) =>
      `Zaruri Reminder: Bhai / Didi, mere ₹${amount} kab tak wapas karoge?`,
    body: (borrowerName, amount, lenderName) =>
`Namaste ${borrowerName},

Umeed hai aap theek honge!

Yeh ek friendly reminder hai ki aapne ${lenderName} se jo ₹${amount} udhaar liye the, uska promised return date ho chuka hai.

Aapne wada kiya tha ki aap time par paise lauta denge. Please mujhe confirm kar dijiye ki aap kab tak paise return kar rahe hain, taaki aage koi awkwardness na ho.

Agar aap already transfer kar chuke hain, toh kripya confirmation reply kar dein.

Shukriya,
${lenderName}
(Automated reminder via PocketPromise)`,
    sms: (borrowerName, amount, lenderName) =>
      `Namaste ${borrowerName}, ${lenderName} ko ₹${amount} wapas karne ka reminder. Please pay back soon! - PocketPromise`,
  },

  // English
  {
    lang: 'en',
    label: 'English (Professional)',
    subject: (borrowerName, amount, lenderName) =>
      `Reminder: ₹${amount} due to ${lenderName}`,
    body: (borrowerName, amount, lenderName) =>
`Hey ${borrowerName},

This is a courtesy reminder regarding the loan of ₹${amount} borrowed from ${lenderName}.

According to your agreement, the promised payback date has passed. Could you please confirm when you will be able to complete this transfer?

Thank you for your cooperation!

Best regards,
${lenderName}
(Automated reminder via PocketPromise)`,
    sms: (borrowerName, amount, lenderName) =>
      `Hey ${borrowerName}, you owe ₹${amount} to ${lenderName}. Please settle the balance as promised. - PocketPromise`,
  },

  // Marathi
  {
    lang: 'mr',
    label: 'मराठी',
    subject: (borrowerName, amount, lenderName) =>
      `स्मरणपत्र: ${lenderName} ला ₹${amount} परत करा`,
    body: (borrowerName, amount, lenderName) =>
`नमस्कार ${borrowerName},

तुम्ही ${lenderName} कडून घेतलेले ₹${amount} रुपये परत करण्याची मुदत संपली आहे. तुम्ही वचन दिले होते की तुम्ही वेळेवर पैसे परत कराल. 

कृपया लवकरात लवकर रक्कम पाठवून सहकार्य करा.

धन्यवाद!
${lenderName}
(PocketPromise द्वारे पाठवलेले रिमाइंडर)`,
    sms: (borrowerName, amount, lenderName) =>
      `नमस्कार ${borrowerName}, कृपया ${lenderName} ला ₹${amount} परत करा. - PocketPromise`,
  },
];

export function getTemplate(index = 0) {
  return templates[index % templates.length];
}

export function getNextLanguageIndex(currentIndex = 0) {
  return (currentIndex + 1) % templates.length;
}

export default templates;
