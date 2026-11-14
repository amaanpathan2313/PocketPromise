import emailjs from '@emailjs/browser';
import { getTemplate } from './messages';

export function isEmailConfigured() {
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

  return Boolean(
    serviceId &&
    serviceId !== 'PLACEHOLDER' &&
    templateId &&
    templateId !== 'PLACEHOLDER' &&
    publicKey &&
    publicKey !== 'PLACEHOLDER'
  );
}

/**
 * Send a reminder email using EmailJS or mailto fallback
 */
export async function sendReminderEmail(loan, lenderName = 'Lender', customText = null, customSubject = null) {
  const recipientEmail = loan.email || loan.borrowerEmail;
  const recipientName = loan.debtor || loan.borrowerName || 'Borrower';
  const amount = Number(loan.amount || 0).toLocaleString('en-IN');

  if (!recipientEmail) {
    throw new Error('Borrower does not have an email address specified.');
  }

  const defaultTemplate = getTemplate(0); // Default to Hindi / Hinglish
  const subject = customSubject || defaultTemplate.subject(recipientName, amount, lenderName);
  const message = customText || defaultTemplate.body(recipientName, amount, lenderName);

  const templateParams = {
    to_email: recipientEmail,
    email: recipientEmail,
    user_email: recipientEmail,
    recipient_email: recipientEmail,
    to: recipientEmail,
    recipient: recipientEmail,
    send_to: recipientEmail,
    to_name: recipientName,
    borrower_name: recipientName,
    from_name: lenderName,
    lender_name: lenderName,
    reply_to: lenderName,
    subject: subject,
    message: message,
    amount: `₹${amount}`,
    due_date: loan.dueDateDisplay || loan.dueDate || 'Immediate',
  };

  const configured = isEmailConfigured();

  if (configured) {
    try {
      const response = await emailjs.send(
        import.meta.env.VITE_EMAILJS_SERVICE_ID,
        import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
        templateParams,
        import.meta.env.VITE_EMAILJS_PUBLIC_KEY
      );
      return { success: true, method: 'emailjs', response };
    } catch (error) {
      console.warn('EmailJS sending failed:', error);
      throw error;
    }
  } else {
    // If template ID is not yet filled in .env, generate mailto link as fallback
    const mailtoUrl = `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(message)}`;

    return { success: true, method: 'mailto', mailtoUrl };
  }
}
