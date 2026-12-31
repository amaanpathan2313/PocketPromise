import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useUser } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import {
  rtdb,
  ref,
  set,
  push,
  update,
  remove,
  onValue,
} from '../lib/firebase';

const PocketPromiseContext = createContext(null);
const AI_PREFS_KEY = 'pocket_promise_ai_prefs';

function matchesOverdueBucket(diffDays, bucketId) {
  if (bucketId === '1-7d') return diffDays <= 7;
  if (bucketId === '8-14d') return diffDays > 7 && diffDays <= 14;
  if (bucketId === '15-30d') return diffDays > 14 && diffDays <= 30;
  if (bucketId === '31-60d') return diffDays > 30 && diffDays <= 60;
  if (bucketId === '60+d') return diffDays > 60 && diffDays <= 90;
  if (bucketId === '90+d') return diffDays > 90;
  return true;
}

export function PocketPromiseProvider({ children }) {
  const { user } = useUser();
  const userId = user?.id || 'public_lender';
  const hasWarnedRuleRef = useRef(false);

  const [loans, setLoans] = useState(() => {
    try {
      const saved = localStorage.getItem('pocket_promise_loans');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.some((l) => l.id === 'loan-1' || l.debtor === 'CredoTrack borrower')) {
          localStorage.removeItem('pocket_promise_loans');
          return [];
        }
        return Array.isArray(parsed) ? parsed : [];
      }
      return [];
    } catch {
      return [];
    }
  });

  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all | active | overdue | repaid
  const [overdueBucketFilter, setOverdueBucketFilter] = useState(null); // null | '1-7d' | ...
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isReceiveModalOpen, setIsReceiveModalOpen] = useState(false);
  const [receivingLoanId, setReceivingLoanId] = useState(null);
  const [selectedLoanId, setSelectedLoanId] = useState(null);
  const [callingLoan, setCallingLoan] = useState(null);
  const [emailingLoan, setEmailingLoan] = useState(null);
  const [whatsappingLoan, setWhatsappingLoan] = useState(null);
  const [lightboxData, setLightboxData] = useState({ isOpen: false, images: [], title: '' });

  const [aiPrefs, setAiPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem(AI_PREFS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore storage errors
    }
    return {
      voiceDialect: 'English (Indian Accent - Polite & Professional)',
      callFrequency: 'Every 24 Hours after Due Date',
      defaultLanguage: 'Hindi / Hinglish',
      relationship: 'friend',
    };
  });

  const updateAiPrefs = (patch) => {
    setAiPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(AI_PREFS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const openLoanDetail = (loan) => setSelectedLoanId(loan?.id || null);
  const closeLoanDetail = () => setSelectedLoanId(null);

  const openReceiveModal = (loan = null) => {
    setReceivingLoanId(loan?.id || null);
    setIsReceiveModalOpen(true);
  };
  const closeReceiveModal = () => {
    setIsReceiveModalOpen(false);
    setReceivingLoanId(null);
  };

  const startEmail = (loan) => setEmailingLoan(loan);
  const closeEmail = () => setEmailingLoan(null);

  const startWhatsApp = (loan) => setWhatsappingLoan(loan);
  const closeWhatsApp = () => setWhatsappingLoan(null);

  const openLightbox = (images, title = 'Loan Proof') => {
    setLightboxData({ isOpen: true, images: Array.isArray(images) ? images : [images], title });
  };

  const closeLightbox = () => {
    setLightboxData({ isOpen: false, images: [], title: '' });
  };

  useEffect(() => {
    try {
      localStorage.setItem('pocket_promise_loans', JSON.stringify(loans));
    } catch (e) {
      console.error('Failed to save loans to localStorage', e);
    }
  }, [loans]);

  useEffect(() => {
    const loansRef = ref(rtdb, 'loans');

    const unsubscribe = onValue(
      loansRef,
      (snapshot) => {
        const val = snapshot.val();
        if (val && typeof val === 'object') {
          const rtdbLoans = Object.entries(val).map(([key, data]) => ({
            id: key,
            ...data,
            dueDateDisplay:
              data.dueDateDisplay ||
              (data.dueDate ? new Date(data.dueDate).toLocaleDateString('en-GB') : ''),
          }));

          rtdbLoans.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
          setLoans(rtdbLoans);
        } else {
          setLoans([]);
        }
        setIsLoading(false);
      },
      (error) => {
        setIsLoading(false);
        if (error.message && error.message.toLowerCase().includes('permission') && !hasWarnedRuleRef.current) {
          hasWarnedRuleRef.current = true;
          console.warn(
            '⚠️ Firebase Realtime Database Permission Denied. Please check Realtime Database rules.'
          );
        } else {
          console.error('Firebase Realtime Database onValue error:', error);
        }
      }
    );

    return () => unsubscribe();
  }, []);

  const totalLent = loans.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
  const totalRecovered = loans.reduce((acc, curr) => {
    if (curr.statusType === 'repaid' || curr.status === 'Repaid') {
      return acc + Number(curr.amount || 0);
    }
    return acc + Math.min(Number(curr.amount || 0), Number(curr.paidAmount || 0));
  }, 0);
  const outstandingDebt = Math.max(0, totalLent - totalRecovered);
  const activeRemindersCount = loans.filter((l) => l.statusType !== 'repaid' && l.status !== 'Repaid').length;

  const addLoan = async (newLoan) => {
    const formattedDate = newLoan.dueDate
      ? new Date(newLoan.dueDate).toLocaleDateString('en-GB')
      : new Date().toLocaleDateString('en-GB');

    const channelsList =
      Array.isArray(newLoan.channels) && newLoan.channels.length > 0
        ? newLoan.channels
        : newLoan.channel
        ? [newLoan.channel]
        : ['ai_call'];

    let statusText = 'AI Call Scheduled';
    if (channelsList.length === 3) {
      statusText = 'AI Call + SMS + Email';
    } else if (channelsList.includes('ai_call') && channelsList.includes('email_sent')) {
      statusText = 'AI Call + Email';
    } else if (channelsList.includes('ai_call') && channelsList.includes('sms')) {
      statusText = 'AI Call + SMS';
    } else if (channelsList.includes('email_sent') && channelsList.includes('sms')) {
      statusText = 'Email + SMS Queued';
    } else if (channelsList.includes('email_sent')) {
      statusText = 'Email Sent';
    } else if (channelsList.includes('sms')) {
      statusText = 'SMS Queued';
    }

    const loansRef = ref(rtdb, 'loans');
    const newLoanRef = push(loansRef);
    const loanId = newLoanRef.key || `loan-${Date.now()}`;

    const loanEntry = {
      id: loanId,
      lenderId: userId,
      lenderName: user?.fullName || user?.firstName || 'Lender',
      debtor: newLoan.debtor,
      borrowerName: newLoan.debtor,
      avatar:
        newLoan.avatar ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(newLoan.debtor)}&backgroundColor=4f46e5,0ea5e9`,
      amount: Number(newLoan.amount),
      dueDate: newLoan.dueDate,
      dueDateDisplay: formattedDate,
      status: statusText,
      statusType: channelsList.includes('ai_call') ? 'ai_call' : channelsList[0],
      channels: channelsList,
      phone: newLoan.phone || '',
      email: newLoan.email || '',
      imageUrls: Array.isArray(newLoan.imageUrls) ? newLoan.imageUrls : [],
      remindersCount: channelsList.length,
      notes: newLoan.notes || '',
      createdAt: new Date().toISOString(),
      paidAt: null,
    };

    setLoans((prev) => [loanEntry, ...prev.filter((l) => l.id !== loanId)]);

    try {
      await set(newLoanRef, loanEntry);
      return loanId;
    } catch (err) {
      console.warn('Could not save to Firebase Realtime Database (saved locally in localStorage):', err);
      if (err.message && err.message.toLowerCase().includes('permission')) {
        toast('Saved locally! Allow read/write in Firebase Realtime Database Rules to sync.', {
          icon: '⚠️',
          duration: 5000,
        });
      }
      return loanId;
    }
  };

  const markAsRepaid = async (loanId) => {
    const timestamp = new Date().toISOString();
    setLoans((prev) =>
      prev.map((l) =>
        l.id === loanId
          ? { ...l, status: 'Repaid', statusType: 'repaid', repaidAt: timestamp, paidAt: timestamp }
          : l
      )
    );

    try {
      const loanRef = ref(rtdb, `loans/${loanId}`);
      await update(loanRef, {
        status: 'Repaid',
        statusType: 'repaid',
        repaidAt: timestamp,
        paidAt: timestamp,
      });
    } catch (err) {
      console.warn('Realtime Database markAsRepaid failed (saved locally):', err);
    }
  };

  const reopenLoan = async (loanId) => {
    setLoans((prev) =>
      prev.map((l) =>
        l.id === loanId
          ? { ...l, status: 'Reminder Active', statusType: 'ai_call', repaidAt: null, paidAt: null, paidAmount: 0 }
          : l
      )
    );

    try {
      const loanRef = ref(rtdb, `loans/${loanId}`);
      await update(loanRef, {
        status: 'Reminder Active',
        statusType: 'ai_call',
        repaidAt: null,
        paidAt: null,
        paidAmount: 0,
      });
    } catch (err) {
      console.warn('Realtime Database reopenLoan failed (saved locally):', err);
    }
  };

  const recordPayment = async (loanId, receivedAmount, note = '') => {
    const target = loans.find((l) => l.id === loanId);
    if (!target) return { settled: false };

    const totalAmount = Number(target.amount || 0);
    const prevPaid = Number(target.paidAmount || 0);
    const nextPaid = Math.min(totalAmount, prevPaid + Number(receivedAmount || 0));
    const settled = nextPaid >= totalAmount;
    const nowIso = new Date().toISOString();

    const existingPayments = Array.isArray(target.payments) ? target.payments : [];
    const nextPayments = [
      ...existingPayments,
      {
        id: `pay-${Date.now()}`,
        amount: Number(receivedAmount || 0),
        date: nowIso,
        note: note.trim(),
      },
    ];

    const updates = {
      paidAmount: nextPaid,
      payments: nextPayments,
      status: settled ? 'Repaid' : 'Partial Paid',
      statusType: settled ? 'repaid' : target.statusType || 'ai_call',
      repaidAt: settled ? nowIso : null,
      paidAt: settled ? nowIso : null,
    };

    setLoans((prev) => prev.map((l) => (l.id === loanId ? { ...l, ...updates } : l)));

    try {
      const loanRef = ref(rtdb, `loans/${loanId}`);
      await update(loanRef, updates);
    } catch (err) {
      console.warn('Realtime Database recordPayment failed (saved locally):', err);
    }

    return { settled, nextPaid, totalAmount };
  };

  const deleteLoan = async (loanId) => {
    setLoans((prev) => prev.filter((l) => l.id !== loanId));
    if (selectedLoanId === loanId) setSelectedLoanId(null);

    try {
      const loanRef = ref(rtdb, `loans/${loanId}`);
      await remove(loanRef);
    } catch (err) {
      console.warn('Realtime Database deleteLoan failed (removed locally):', err);
    }
  };

  const updateLoan = async (loanId, updates) => {
    const normalizedUpdates = { ...updates };
    if (normalizedUpdates.debtor) {
      normalizedUpdates.borrowerName = normalizedUpdates.debtor;
    }
    if (normalizedUpdates.dueDate) {
      normalizedUpdates.dueDateDisplay = new Date(normalizedUpdates.dueDate).toLocaleDateString('en-GB');
    }

    setLoans((prev) =>
      prev.map((l) => (l.id === loanId ? { ...l, ...normalizedUpdates } : l))
    );

    try {
      const loanRef = ref(rtdb, `loans/${loanId}`);
      await update(loanRef, normalizedUpdates);
    } catch (err) {
      console.warn('Realtime Database updateLoan failed:', err);
    }
  };

  const startAICall = (loan) => setCallingLoan(loan);
  const closeAICall = () => setCallingLoan(null);

  const now = new Date();
  const filteredLoans = loans.filter((l) => {
    const isRepaid = l.status === 'Repaid' || l.statusType === 'repaid';
    const dueObj = l.dueDate ? new Date(l.dueDate) : null;
    const isOverdue = !isRepaid && dueObj && dueObj < now;

    if (statusFilter === 'active' && isRepaid) return false;
    if (statusFilter === 'overdue' && !isOverdue) return false;
    if (statusFilter === 'repaid' && !isRepaid) return false;

    if (overdueBucketFilter) {
      if (!isOverdue) return false;
      const diffDays = Math.floor((now - dueObj) / (1000 * 60 * 60 * 24));
      if (!matchesOverdueBucket(diffDays, overdueBucketFilter)) return false;
    }

    if (activeTab === 'reminders' && isRepaid) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (l.debtor && l.debtor.toLowerCase().includes(q)) ||
      (l.borrowerName && l.borrowerName.toLowerCase().includes(q)) ||
      (l.status && l.status.toLowerCase().includes(q)) ||
      (l.phone && l.phone.toLowerCase().includes(q)) ||
      (l.email && l.email.toLowerCase().includes(q)) ||
      String(l.amount).includes(q)
    );
  });

  const selectedLoan = loans.find((l) => l.id === selectedLoanId) || null;

  return (
    <PocketPromiseContext.Provider
      value={{
        loans: filteredLoans,
        allLoans: loans,
        isLoading,
        totalLent,
        totalRecovered,
        outstandingDebt,
        activeRemindersCount,
        searchQuery,
        setSearchQuery,
        statusFilter,
        setStatusFilter,
        overdueBucketFilter,
        setOverdueBucketFilter,
        activeTab,
        setActiveTab,
        isAddModalOpen,
        setIsAddModalOpen,
        isReceiveModalOpen,
        receivingLoan: loans.find((l) => l.id === receivingLoanId) || null,
        openReceiveModal,
        closeReceiveModal,
        selectedLoan,
        openLoanDetail,
        closeLoanDetail,
        callingLoan,
        startAICall,
        closeAICall,
        emailingLoan,
        startEmail,
        closeEmail,
        whatsappingLoan,
        startWhatsApp,
        closeWhatsApp,
        lightboxData,
        openLightbox,
        closeLightbox,
        aiPrefs,
        updateAiPrefs,
        addLoan,
        markAsRepaid,
        reopenLoan,
        recordPayment,
        deleteLoan,
        updateLoan,
        setLoans,
      }}
    >
      {children}
    </PocketPromiseContext.Provider>
  );
}

export function usePocketPromise() {
  const context = useContext(PocketPromiseContext);
  if (!context) {
    throw new Error('usePocketPromise must be used within a PocketPromiseProvider');
  }
  return context;
}
