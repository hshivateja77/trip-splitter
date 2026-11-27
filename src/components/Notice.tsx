import { useEffect } from 'react';

interface NoticeProps {
  message: string;
  onDismiss: () => void;
}

const AUTO_DISMISS_MS = 6000;

export function Notice({ message, onDismiss }: NoticeProps) {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    <div className="notice" role="status">
      <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">
        <circle cx="10" cy="10" r="10" fill="currentColor" />
        <path d="M5.8 10.4l2.9 2.9 5.5-5.8" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <p>{message}</p>
      <button type="button" className="icon-button" onClick={onDismiss} aria-label="Dismiss message">
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}
