import React from 'react';
import {
  GRADIENT_DIALOG,
  GRADIENT_DANGER,
  GRADIENT_PLAY,
  rgbaPurple,
  SHADOW_PURPLE_DIALOG,
} from '../../constants/colors';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  busy?: boolean;
  tone?: 'default' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  busy = false,
  tone = 'default',
  onConfirm,
  onCancel,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(6,6,15,0.7)', backdropFilter: 'blur(4px)' }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full max-w-sm p-6 rounded-2xl animate-bounce-in"
        style={{
          background: GRADIENT_DIALOG,
          border: `1px solid ${rgbaPurple(0.25)}`,
          boxShadow: SHADOW_PURPLE_DIALOG,
        }}
      >
        <h2 className="font-display font-bold text-lg text-ama-text mb-2">{title}</h2>
        <p className="text-sm text-ama-muted leading-relaxed mb-6">{message}</p>
        <div className="flex gap-3 justify-end">
          <button
            type="button"
            className="px-4 py-2 text-sm font-semibold rounded-xl text-ama-muted hover:text-ama-text hover:bg-white/5 transition-all duration-200"
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="px-4 py-2 text-sm font-semibold rounded-xl text-white transition-all duration-200 active:scale-95 disabled:opacity-50"
            style={{
              background: tone === 'danger' ? GRADIENT_DANGER : GRADIENT_PLAY,
              boxShadow: `0 4px 16px ${rgbaPurple(0.3)}`,
            }}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
