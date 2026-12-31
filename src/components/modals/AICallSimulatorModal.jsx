import { useState, useEffect } from 'react';
import { FiPhoneOff, FiMic, FiMicOff, FiVolume2, FiVolumeX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import NativeDialog from '../ui/NativeDialog';

export default function AICallSimulatorModal() {
  const { callingLoan, closeAICall, aiPrefs } = usePocketPromise();
  const [seconds, setSeconds] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [callStage, setCallStage] = useState('dialing');

  useEffect(() => {
    if (!callingLoan) {
      setSeconds(0);
      setCallStage('dialing');
      setIsSpeaking(false);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    const connectTimer = setTimeout(() => setCallStage('active'), 1400);
    const interval = setInterval(() => setSeconds((prev) => prev + 1), 1000);

    return () => {
      clearTimeout(connectTimer);
      clearInterval(interval);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [callingLoan]);

  const formattedAmount = callingLoan ? `₹${Number(callingLoan.amount || 0).toLocaleString('en-IN')}` : '₹0';
  const scriptText = callingLoan
    ? `Hello ${callingLoan.debtor}, this is a courteous reminder from PocketPromise regarding ₹${Number(
        callingLoan.amount || 0
      ).toLocaleString('en-IN')} due on ${callingLoan.dueDateDisplay || callingLoan.dueDate}.`
    : '';

  const formatTimer = (sec) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  const handleToggleVoicePreview = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast.error('Speech preview is not supported in this browser.');
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(scriptText);
    utterance.rate = 0.98;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleToggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      }
      return next;
    });
  };

  const handleEndCall = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    closeAICall();
  };

  return (
    <NativeDialog
      isOpen={Boolean(callingLoan)}
      onClose={handleEndCall}
      labelledBy="ai-call-title"
      maxWidth="420px"
    >
      {callingLoan && (
        <div style={{ padding: '28px 24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <span
            style={{
              backgroundColor: 'var(--primary-tint)',
              color: 'var(--primary)',
              border: '1px solid var(--primary-border)',
              borderRadius: '9999px',
              padding: '3px 12px',
              fontSize: '0.72rem',
              fontWeight: 600,
              marginBottom: '18px',
            }}
          >
            Simulated AI Voice Preview · {aiPrefs?.voiceDialect?.split('(')[0]?.trim() || 'Default'}
          </span>

          <img
            src={callingLoan.avatar}
            alt={callingLoan.debtor}
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2px solid var(--border-strong)',
              marginBottom: '12px',
            }}
          />

          <h1
            id="ai-call-title"
            style={{
              fontSize: '1.15rem',
              fontWeight: 600,
              fontFamily: 'var(--font-display)',
              color: 'var(--text-primary)',
              margin: 0,
            }}
          >
            {callingLoan.debtor}
          </h1>

          <p className="tabular-nums" style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            {callingLoan.phone || 'No phone number'} · {formattedAmount}
          </p>

          <div
            className="tabular-nums"
            style={{
              marginTop: '12px',
              fontSize: '0.85rem',
              fontWeight: 600,
              color: callStage === 'active' ? 'var(--success)' : 'var(--warning)',
            }}
          >
            {callStage === 'dialing' ? 'Connecting preview...' : `Active · ${formatTimer(seconds)}`}
          </div>

          <div
            className="saas-inset"
            style={{
              marginTop: '16px',
              padding: '12px 14px',
              textAlign: 'left',
              fontSize: '0.8125rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.5,
              width: '100%',
            }}
          >
            &ldquo;{scriptText}&rdquo;
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginTop: '22px' }}>
            <button
              type="button"
              aria-pressed={isMuted}
              onClick={handleToggleMute}
              title={isMuted ? 'Unmute' : 'Mute'}
              aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
              className="saas-btn saas-btn-secondary"
              style={{
                width: '44px',
                height: '44px',
                padding: 0,
                borderRadius: '50%',
                borderColor: isMuted ? 'var(--danger-border)' : undefined,
                color: isMuted ? 'var(--danger)' : undefined,
              }}
            >
              {isMuted ? <FiMicOff size={18} /> : <FiMic size={18} />}
            </button>

            <button
              type="button"
              onClick={handleEndCall}
              aria-label="End call preview"
              title="End Call"
              className="saas-btn"
              style={{
                width: '52px',
                height: '52px',
                padding: 0,
                borderRadius: '50%',
                backgroundColor: 'var(--danger)',
                color: 'var(--text-inverse)',
              }}
            >
              <FiPhoneOff size={20} />
            </button>

            <button
              type="button"
              aria-pressed={isSpeaking}
              onClick={handleToggleVoicePreview}
              title={isSpeaking ? 'Stop voice preview' : 'Play voice preview'}
              aria-label={isSpeaking ? 'Stop voice preview' : 'Play voice preview'}
              className="saas-btn saas-btn-secondary"
              style={{
                width: '44px',
                height: '44px',
                padding: 0,
                borderRadius: '50%',
                borderColor: isSpeaking ? 'var(--primary-border)' : undefined,
                color: isSpeaking ? 'var(--primary)' : undefined,
              }}
            >
              {isSpeaking ? <FiVolumeX size={18} /> : <FiVolume2 size={18} />}
            </button>
          </div>
        </div>
      )}
    </NativeDialog>
  );
}
