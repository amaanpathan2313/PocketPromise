import { useState, useEffect } from 'react';
import { FiX, FiChevronLeft, FiChevronRight, FiExternalLink } from 'react-icons/fi';
import NativeDialog from '../ui/NativeDialog';

export default function ImageLightboxModal({ isOpen, images = [], title = 'Proof Document', onClose }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    setCurrentIndex(0);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || images.length <= 1) return;
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') setCurrentIndex((prev) => (prev + 1) % images.length);
      if (e.key === 'ArrowLeft') setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, images.length]);

  if (!isOpen || !images?.length) return null;

  const currentUrl = images[currentIndex] || images[0];
  const isDataUrl = typeof currentUrl === 'string' && currentUrl.startsWith('data:');

  return (
    <NativeDialog
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="lightbox-title"
      maxWidth="760px"
    >
      {/* Top Bar */}
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <h1
            id="lightbox-title"
            style={{
              fontSize: '1rem',
              fontWeight: 600,
              fontFamily: 'var(--font-display)',
              color: 'var(--text-primary)',
              margin: 0,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {title}
          </h1>
          {images.length > 1 && (
            <span className="tabular-nums" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {currentIndex + 1} / {images.length}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {!isDataUrl && (
            <a
              href={currentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="saas-btn saas-btn-secondary"
              style={{ minHeight: '34px', padding: '6px 10px', fontSize: '0.8rem' }}
            >
              <FiExternalLink size={14} />
              Open Original
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close proof viewer"
            className="saas-btn saas-btn-ghost"
            style={{ minHeight: '34px', padding: '6px' }}
          >
            <FiX size={18} />
          </button>
        </div>
      </div>

      {/* Image Viewport */}
      <div
        className="saas-inset"
        style={{
          margin: '16px 20px',
          padding: '12px',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '320px',
        }}
      >
        {images.length > 1 && (
          <button
            type="button"
            onClick={() => setCurrentIndex((prev) => (prev - 1 + images.length) % images.length)}
            aria-label="Previous image"
            className="saas-btn saas-btn-secondary"
            style={{ position: 'absolute', left: '12px', minHeight: '36px', width: '36px', padding: 0, borderRadius: '50%' }}
          >
            <FiChevronLeft size={18} />
          </button>
        )}

        <img
          src={currentUrl}
          alt={`${title} ${currentIndex + 1}`}
          style={{
            maxWidth: '100%',
            maxHeight: '60dvh',
            borderRadius: '10px',
            objectFit: 'contain',
          }}
        />

        {images.length > 1 && (
          <button
            type="button"
            onClick={() => setCurrentIndex((prev) => (prev + 1) % images.length)}
            aria-label="Next image"
            className="saas-btn saas-btn-secondary"
            style={{ position: 'absolute', right: '12px', minHeight: '36px', width: '36px', padding: 0, borderRadius: '50%' }}
          >
            <FiChevronRight size={18} />
          </button>
        )}
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', padding: '0 20px 18px', flexWrap: 'wrap' }}>
          {images.map((url, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              aria-label={`Select proof image ${idx + 1}`}
              style={{
                padding: 0,
                borderRadius: '8px',
                overflow: 'hidden',
                border: idx === currentIndex ? '2px solid var(--primary)' : '1px solid var(--border-subtle)',
                cursor: 'pointer',
                background: 'transparent',
              }}
            >
              <img src={url} alt="" style={{ width: '56px', height: '42px', objectFit: 'cover', display: 'block' }} />
            </button>
          ))}
        </div>
      )}
    </NativeDialog>
  );
}
