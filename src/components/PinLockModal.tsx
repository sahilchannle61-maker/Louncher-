import {useEffect, useState} from 'react';
import {Delete, Lock, X} from 'lucide-react';

interface PinLockModalProps {
  isOpen: boolean;
  title: string;
  subtitle: string;
  expectedPin: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function PinLockModal({
  isOpen,
  title,
  subtitle,
  expectedPin,
  onSuccess,
  onCancel,
}: PinLockModalProps) {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setEntered('');
      setError(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      } else if (/^\d$/.test(e.key)) {
        e.preventDefault();
        setError(false);
        setEntered((prev) => (prev.length < 4 ? prev + e.key : prev));
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setError(false);
        setEntered((prev) => prev.slice(0, -1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onCancel]);

  useEffect(() => {
    if (entered.length === 4) {
      if (entered === expectedPin) {
        onSuccess();
        setEntered('');
      } else {
        setError(true);
        const t = window.setTimeout(() => setEntered(''), 420);
        return () => window.clearTimeout(t);
      }
    }
  }, [entered, expectedPin, onSuccess]);

  if (!isOpen) return null;

  const pushDigit = (digit: string) => {
    setError(false);
    setEntered((prev) => (prev.length < 4 ? prev + digit : prev));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="animate-fade-lift w-full max-w-[340px] rounded-3xl border border-white/14 bg-[#141714]/96 p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.08]">
              <Lock className="h-4 w-4 text-[#f4f2ec]" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-[#f4f2ec]">
                {title}
              </h2>
              <p className="text-xs text-[#9ca298]">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel PIN entry"
            className="tv-focus-ring flex h-8 w-8 items-center justify-center rounded-lg text-[#9ca298] hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 4 PIN slots */}
        <div className="mt-6 flex justify-center gap-3">
          {[0, 1, 2, 3].map((slot) => {
            const filled = entered.length > slot;
            return (
              <div
                key={slot}
                className={`flex h-12 w-12 items-center justify-center rounded-xl border text-lg font-mono transition-all ${
                  error
                    ? 'border-rose-400/70 bg-rose-500/15 text-rose-200'
                    : filled
                      ? 'border-white/60 bg-white/[0.14] text-white'
                      : 'border-white/14 bg-white/[0.04]'
                }`}
              >
                {filled ? '•' : ''}
              </div>
            );
          })}
        </div>

        {error && (
          <p className="mt-3 text-center text-xs text-rose-300">
            Incorrect PIN. Try again.
          </p>
        )}

        {/* Remote-friendly Keypad */}
        <div className="mt-6 grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => pushDigit(digit)}
              className="tv-focus-ring h-12 rounded-xl border border-white/10 bg-white/[0.06] font-mono text-base font-medium text-[#f4f2ec] transition-colors hover:bg-white/[0.14]"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={onCancel}
            className="tv-focus-ring h-12 rounded-xl border border-white/10 bg-white/[0.03] text-xs font-medium text-[#aeb4aa] hover:bg-white/[0.1] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => pushDigit('0')}
            className="tv-focus-ring h-12 rounded-xl border border-white/10 bg-white/[0.06] font-mono text-base font-medium text-[#f4f2ec] transition-colors hover:bg-white/[0.14]"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => setEntered((p) => p.slice(0, -1))}
            aria-label="Delete digit"
            className="tv-focus-ring flex h-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-[#d5dad1] hover:bg-white/[0.1] hover:text-white"
          >
            <Delete className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
