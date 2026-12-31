import { useEffect, useRef } from 'react';

/**
 * Accessible native <dialog> modal wrapper using showModal() with light-dismiss fallback.
 */
export default function NativeDialog({
  isOpen,
  onClose,
  labelledBy,
  ariaLabel,
  maxWidth = '540px',
  preventBackdropClose = false,
  children,
}) {
  const dialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e) => {
      if (preventBackdropClose) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      onClose?.();
    };

    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const handlePointerDown = (e) => {
      pressedOutsideRef.current = isOutside(e);
    };

    const handlePointerUp = (e) => {
      if (!preventBackdropClose && pressedOutsideRef.current && isOutside(e)) {
        onClose?.();
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [onClose, preventBackdropClose]);

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      aria-label={!labelledBy ? ariaLabel : undefined}
      closedby={preventBackdropClose ? 'none' : 'any'}
      style={{
        margin: 'auto',
        padding: 0,
        width: `min(calc(100% - 24px), ${maxWidth})`,
        maxHeight: '90dvh',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-xl)',
        backgroundColor: 'var(--bg-surface)',
        color: 'var(--text-primary)',
        boxShadow: 'var(--shadow-strong)',
        overflow: 'hidden',
      }}
    >
      <div style={{ maxHeight: '90dvh', overflowY: 'auto' }}>{children}</div>
    </dialog>
  );
}

