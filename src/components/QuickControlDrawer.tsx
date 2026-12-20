import {useEffect, useRef, useState} from 'react';
import {
  Bluetooth,
  CalendarClock,
  ChevronRight,
  Cpu,
  HardDrive,
  LayoutGrid,
  Monitor,
  Moon,
  RotateCcw,
  ShieldAlert,
  Volume2,
  Wifi,
  X,
} from 'lucide-react';
import {QUICK_SHORTCUTS} from '../data/defaults';
import {QuickShortcutItem} from '../types';
import {openNativeSettings} from '../utils/androidBridge';
import {moveSpatialFocus} from '../utils/tvFocus';

interface QuickControlDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify: (message: string) => void;
}

function getShortcutIcon(id: string) {
  const cls = 'w-[18px] h-[18px] text-[#e1e4dd]';
  switch (id) {
    case 'wifi':
      return <Wifi className={cls} strokeWidth={1.7} />;
    case 'bluetooth':
      return <Bluetooth className={cls} strokeWidth={1.7} />;
    case 'display':
      return <Monitor className={cls} strokeWidth={1.7} />;
    case 'sound':
      return <Volume2 className={cls} strokeWidth={1.7} />;
    case 'storage':
      return <HardDrive className={cls} strokeWidth={1.7} />;
    case 'device-info':
      return <Cpu className={cls} strokeWidth={1.7} />;
    case 'apps':
      return <LayoutGrid className={cls} strokeWidth={1.7} />;
    case 'date-time':
      return <CalendarClock className={cls} strokeWidth={1.7} />;
    case 'restart':
      return <RotateCcw className={cls} strokeWidth={1.7} />;
    case 'sleep':
      return <Moon className={cls} strokeWidth={1.7} />;
    default:
      return <Monitor className={cls} strokeWidth={1.7} />;
  }
}

export function QuickControlDrawer({
  isOpen,
  onClose,
  onNotify,
}: QuickControlDrawerProps) {
  const [selected, setSelected] = useState<QuickShortcutItem | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);

  // Move physical TV remote focus into the drawer immediately when opened
  useEffect(() => {
    if (!isOpen) {
      setSelected(null);
      return;
    }
    const id = window.setTimeout(() => {
      const first = drawerRef.current?.querySelector<HTMLButtonElement>(
        '[data-tv-shortcut="true"]',
      );
      first?.focus({preventScroll: true});
    }, 40);
    return () => window.clearTimeout(id);
  }, [isOpen]);

  // Trap TV remote DPAD navigation cleanly inside the open drawer
  useEffect(() => {
    if (!isOpen) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        if (selected) {
          setSelected(null);
        } else {
          onClose();
        }
        return;
      }

      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        e.preventDefault();
        e.stopPropagation();
        if (drawerRef.current) {
          moveSpatialFocus(e.key, drawerRef.current);
        }
      }
    };

    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [isOpen, selected, onClose]);

  if (!isOpen) return null;

  const grouped: {label: string; items: QuickShortcutItem[]}[] = [
    {
      label: 'Connectivity',
      items: QUICK_SHORTCUTS.filter((s) => s.category === 'connectivity'),
    },
    {
      label: 'System & Device',
      items: QUICK_SHORTCUTS.filter((s) => s.category === 'system'),
    },
    {
      label: 'Power (Where Supported)',
      items: QUICK_SHORTCUTS.filter((s) => s.category === 'power'),
    },
  ];

  const handleTriggerIntent = (item: QuickShortcutItem) => {
    if (item.id === 'restart') {
      onNotify(
        'Restart TV requires privileged system permission. Opening Device Settings fallback where supported.',
      );
      openNativeSettings('device-info');
      return;
    }

    if (openNativeSettings(item.id)) {
      onNotify(`Opened ${item.title}.`);
      return;
    }

    if (item.accessLevel === 'restricted-system') {
      onNotify(
        `${item.title}: Restricted system API on standard Android TV. Opening fallback guidance instead of faking action.`,
      );
    } else {
      onNotify(`Prepared ${item.androidApi} (browser preview only — no system change made).`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Quick Shortcut Control Center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        ref={drawerRef}
        className="animate-drawer flex h-full w-full max-w-[440px] flex-col border-l border-white/12 bg-[#141714]/94 backdrop-blur-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight text-[#f4f2ec]">
              Quick Controls
            </h2>
            <p className="mt-0.5 text-xs text-[#a1a79d]">
              Official Android Settings intents · D-Pad navigable
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Controls"
            className="tv-focus-ring flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-[#e1e4dd] transition-colors hover:bg-white/[0.14] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {grouped.map((group) => (
            <div key={group.label} className="mb-6 last:mb-0">
              <div className="mb-2.5 px-2 text-xs font-medium text-[#8d948a]">
                {group.label}
              </div>
              <div className="space-y-1.5">
                {group.items.map((item) => {
                  const isSelected = selected?.id === item.id;
                  const isRestricted = item.accessLevel === 'restricted-system';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-tv-shortcut="true"
                      onClick={() => setSelected(item)}
                      className={`tv-focus-ring flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left transition-all duration-150 ${
                        isSelected
                          ? 'bg-white/[0.15] ring-1 ring-white/50'
                          : 'bg-white/[0.03] hover:bg-white/[0.09] focus-visible:bg-white/[0.12]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.07]">
                          {getShortcutIcon(item.id)}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[#f4f2ec]">
                            {item.title}
                          </div>
                          <div className="truncate text-xs text-[#9ca298]">
                            {item.description}
                            {isRestricted ? ' · Restricted API' : ''}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#868d82]" />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-white/10 bg-[#0f120f]/95 px-6 py-5">
          {selected ? (
            <div className="animate-fade-lift space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#f4f2ec]">
                    {selected.title}
                  </h3>
                  <p className="mt-1 break-all font-mono text-[11px] text-[#c3c9bf]">
                    {selected.androidApi}
                  </p>
                </div>
                {selected.accessLevel === 'restricted-system' && (
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
                )}
              </div>

              <p className="text-xs leading-relaxed text-[#a8aea4]">
                {selected.fallbackNote}
              </p>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleTriggerIntent(selected)}
                  className="tv-focus-ring flex-1 rounded-xl bg-[#f4f2ec] px-4 py-2.5 text-xs font-semibold text-[#111310] transition-opacity hover:opacity-90 whitespace-nowrap"
                >
                  {selected.simulatedActionLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="tv-focus-ring rounded-xl border border-white/12 px-4 py-2.5 text-xs font-medium text-[#e1e4dd] transition-colors hover:bg-white/[0.08] whitespace-nowrap"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-[#8d948a]">
              Select any shortcut with OK / Enter to inspect its official Android intent
              and fallback behavior. Restricted controls are never faked silently.
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
