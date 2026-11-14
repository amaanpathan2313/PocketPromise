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

export function PocketPromiseProvider({ children }) {
  const { user } = useUser();
  const userId = user?.id || 'public_lender';
  const hasWarnedRuleRef = useRef(false);

  // Initialize from localStorage for instantaneous zero-latency render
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

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [callingLoan, setCallingLoan] = useState(null);
  const [emailingLoan, setEmailingLoan] = useState(null);
  const [lightboxData, setLightboxData] = useState({ isOpen: false, images: [], title: '' });

  const startEmail = (loan) => setEmailingLoan(loan);
  const closeEmail = () => setEmailingLoan(null);

  const openLightbox = (images, title = 'Loan Proof') => {
    setLightboxData({ isOpen: true, images: Array.isArray(images) ? images : [images], title });
  };

  const closeLightbox = () => {
    setLightboxData({ isOpen: false, images: [], title: '' });
  };

  // Sync state to localStorage as fast offline cache
  useEffect(() => {
    try {
      localStorage.setItem('pocket_promise_loans', JSON.stringify(loans));
    } catch (e) {
      console.error('Failed to save loans to localStorage', e);
    }
  }, [loans]);

  // Real-time Firebase Realtime Database Listener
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

          // Sort by creation date descending
          rtdbLoans.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
          setLoans(rtdbLoans);
        }
      },
      (error) => {
        if (error.message && error.message.toLowerCase().includes('permission') && !hasWarnedRuleRef.current) {
          hasWarnedRuleRef.current = true;
          console.warn(
            '⚠️ Firebase Realtime Database Permission Denied. Please set rules to allow read/write in Firebase Console: https://console.firebase.google.com/project/pocket-promise-d2b1d/database/pocket-promise-d2b1d-default-rtdb/rules'
          );
        } else {
          console.error('Firebase Realtime Database onValue error:', error);
        }
      }
    );

    return () => unsubscribe();
  }, []);

  // Dynamic Financial calculations
  const totalLent = loans.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
  const totalRecovered = loans
    .filter((l) => l.statusType === 'repaid' || l.status === 'Repaid')
    .reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
  const outstandingDebt = Math.max(0, totalLent - totalRecovered);
  const activeRemindersCount = loans.filter((l) => l.statusType !== 'repaid' && l.status !== 'Repaid').length;

  /**
   * Add a new loan: saves to Firebase Realtime Database + updates local cache
   */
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

    // Generate push reference in Firebase Realtime Database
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
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(newLoan.debtor)}&backgroundColor=00d2ff,0072ff`,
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

    // 1. Optimistic instant local update
    setLoans((prev) => [loanEntry, ...prev.filter((l) => l.id !== loanId)]);

    // 2. Persist directly to Firebase Realtime Database
    try {
      await set(newLoanRef, loanEntry);
      return loanId;
    } catch (err) {
      console.warn('Could not save to Firebase Realtime Database (saved locally in localStorage):', err);
      if (err.message && err.message.toLowerCase().includes('permission')) {
        toast('Saved locally! To enable Realtime Database sync, allow read/write in Firebase Console Rules.', {
          icon: '⚠️',
          duration: 5000,
        });
      }
      return loanId;
    }
  };

  /**
   * Mark as repaid: updates both state and Firebase Realtime Database
   */
  const markAsRepaid = async (loanId) => {
    // 1. Optimistic update
    setLoans((prev) =>
      prev.map((l) =>
        l.id === loanId
          ? { ...l, status: 'Repaid', statusType: 'repaid', repaidAt: new Date().toISOString() }
          : l
      )
    );

    // 2. Firebase Realtime Database update
    try {
      const loanRef = ref(rtdb, `loans/${loanId}`);
      await update(loanRef, {
        status: 'Repaid',
        statusType: 'repaid',
        repaidAt: new Date().toISOString(),
      });
    } catch (err) {
      console.warn('Realtime Database markAsRepaid failed (saved locally):', err);
    }
  };

  /**
   * Delete loan: deletes from both state and Firebase Realtime Database
   */
  const deleteLoan = async (loanId) => {
    // 1. Optimistic delete
    setLoans((prev) => prev.filter((l) => l.id !== loanId));

    // 2. Firebase Realtime Database delete
    try {
      const loanRef = ref(rtdb, `loans/${loanId}`);
      await remove(loanRef);
    } catch (err) {
      console.warn('Realtime Database deleteLoan failed (removed locally):', err);
    }
  };

  /**
   * Update loan fields (e.g., remindersCount, lastReminderSent) in state & Realtime Database
   */
  const updateLoan = async (loanId, updates) => {
    setLoans((prev) =>
      prev.map((l) => (l.id === loanId ? { ...l, ...updates } : l))
    );

    try {
      const loanRef = ref(rtdb, `loans/${loanId}`);
      await update(loanRef, updates);
    } catch (err) {
      console.warn('Realtime Database updateLoan failed:', err);
    }
  };

  const startAICall = (loan) => {
    setCallingLoan(loan);
  };

  const closeAICall = () => {
    setCallingLoan(null);
  };

  const filteredLoans = loans.filter((l) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (l.debtor && l.debtor.toLowerCase().includes(q)) ||
      (l.status && l.status.toLowerCase().includes(q)) ||
      String(l.amount).includes(q)
    );
  });

  return (
    <PocketPromiseContext.Provider
      value={{
        loans: filteredLoans,
        allLoans: loans,
        totalLent,
        totalRecovered,
        outstandingDebt,
        activeRemindersCount,
        searchQuery,
        setSearchQuery,
        activeTab,
        setActiveTab,
        isAddModalOpen,
        setIsAddModalOpen,
        callingLoan,
        startAICall,
        closeAICall,
        emailingLoan,
        startEmail,
        closeEmail,
        lightboxData,
        openLightbox,
        closeLightbox,
        addLoan,
        markAsRepaid,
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
