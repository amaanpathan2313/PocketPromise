import { useState, useEffect, useCallback, useRef } from 'react';
import { FiPhoneOff, FiMic, FiMicOff, FiVolume2, FiVolumeX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import { useLanguage } from '../../context/LanguageContext';
import { selectVoiceForLocale } from '../../lib/speechVoice';
import NativeDialog from '../ui/NativeDialog';

function CallSessionContent({ callingLoan, onClose }) {
  const { language, speechLocale, languageLabel, t } = useLanguage();
  const [seconds, setSeconds] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [callStage, setCallStage] = useState('dialing');
  const [voices, setVoices] = useState(() =>
    typeof window !== 'undefined' && 'speechSynthesis' in window
      ? window.speechSynthesis.getVoices()
      : []
  );

  const isMutedRef = useRef(false);
  const hasAutoPlayedRef = useRef(false);

  const formattedAmount = `₹${Number(callingLoan.amount || 0).toLocaleString('en-IN')}`;
  const dueDateLabel = callingLoan.dueDateDisplay || callingLoan.dueDate || '';
  const scriptText = t('call.script', {
    name: callingLoan.debtor || callingLoan.borrowerName || '',
    amount: formattedAmount,
    date: dueDateLabel,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
    const synth = window.speechSynthesis;
    const handleVoicesChanged = () => setVoices(synth.getVoices());
    synth.addEventListener?.('voiceschanged', handleVoicesChanged);
    return () => synth.removeEventListener?.('voiceschanged', handleVoicesChanged);
  }, []);

  const speakScript = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast.error(t('call.unsupported'));
      return;
    }

    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(scriptText);
    utterance.lang = speechLocale;
    const availableVoices = voices.length > 0 ? voices : synth.getVoices();
    const matchedVoice = selectVoiceForLocale(availableVoices, language, speechLocale);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }
    utterance.rate = 0.96;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    synth.speak(utterance);
  }, [language, scriptText, speechLocale, t, voices]);

  useEffect(() => {
    const connectTimer = setTimeout(() => {
      setCallStage('active');
      if (!isMutedRef.current && !hasAutoPlayedRef.current) {
        hasAutoPlayedRef.current = true;
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          speakScript();
        }
      }
    }, 1400);

    const interval = setInterval(() => setSeconds((prev) => prev + 1), 1000);

    return () => {
      clearTimeout(connectTimer);
      clearInterval(interval);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speakScript]);

  const formatTimer = (sec) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  const handleToggleVoicePreview = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast.error(t('call.unsupported'));
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    speakScript();
  };

  const handleToggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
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
    onClose();
  };

  return (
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
        {t('call.badge', { lang: languageLabel })}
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
        {callingLoan.phone || t('call.noPhone')} · {formattedAmount}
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
        {callStage === 'dialing'
          ? t('call.connecting')
          : isSpeaking
          ? `${t('call.active', { time: formatTimer(seconds) })} · ${t('call.speaking', { lang: languageLabel })}`
          : t('call.active', { time: formatTimer(seconds) })}
      </div>

      <div
        lang={language}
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
          title={isMuted ? t('call.unmute') : t('call.mute')}
          aria-label={isMuted ? t('call.unmute') : t('call.mute')}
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
          aria-label={t('call.end')}
          title={t('call.end')}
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
          title={isSpeaking ? t('call.stopVoice') : t('call.playVoice')}
          aria-label={isSpeaking ? t('call.stopVoice') : t('call.playVoice')}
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
  );
}

export default function AICallSimulatorModal() {
  const { callingLoan, closeAICall } = usePocketPromise();

  const handleClose = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    closeAICall();
  };

  return (
    <NativeDialog
      isOpen={Boolean(callingLoan)}
      onClose={handleClose}
      labelledBy="ai-call-title"
      maxWidth="420px"
    >
      {callingLoan && (
        <CallSessionContent
          key={callingLoan.id}
          callingLoan={callingLoan}
          onClose={handleClose}
        />
      )}
    </NativeDialog>
  );
}
