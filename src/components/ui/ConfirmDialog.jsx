import { FiAlertTriangle } from 'react-icons/fi';
import NativeDialog from './NativeDialog';

/**
 * Confirmation dialog for destructive or high-impact actions using native <dialog>.
 */
export default function ConfirmDialog({
  isOpen,
  title = 'Confirm action',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
}) {
  return (
    <NativeDialog
      isOpen={isOpen}
      onClose={onCancel}
      labelledBy="confirm-dialog-title"
      maxWidth="420px"
    >
      <div style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', marginBottom: '20px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: variant === 'danger' ? 'var(--danger-tint)' : 'var(--primary-tint)',
              color: variant === 'danger' ? 'var(--danger)' : 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <FiAlertTriangle size={20} />
          </div>

          <div style={{ minWidth: 0 }}>
            <h1
              id="confirm-dialog-title"
              style={{
                fontSize: '1.05rem',
                fontWeight: 600,
                fontFamily: 'var(--font-display)',
                color: 'var(--text-primary)',
                marginBottom: '6px',
              }}
            >
              {title}
            </h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {message}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="saas-btn saas-btn-secondary"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={variant === 'danger' ? 'saas-btn saas-btn-danger' : 'saas-btn saas-btn-primary'}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </NativeDialog>
  );
}
