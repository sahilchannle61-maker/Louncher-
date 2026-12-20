import {useState} from 'react';
import {AlertTriangle, Check, Copy, ExternalLink, ShieldCheck} from 'lucide-react';
import {OEM_TROUBLESHOOTING} from '../data/defaults';
import {openNativeHomeChooser} from '../utils/androidBridge';

interface DefaultSetupViewProps {
  setupStepCompleted: boolean;
  allTestsPassed: boolean;
  passCount: number;
  totalTests: number;
  onToggleSetupComplete: () => void;
  onGoToTests: () => void;
  onNotify: (msg: string) => void;
}

const ADB_CHECK_CMD =
  'adb shell cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.HOME';

export function DefaultSetupView({
  setupStepCompleted,
  allTestsPassed,
  passCount,
  totalTests,
  onToggleSetupComplete,
  onGoToTests,
  onNotify,
}: DefaultSetupViewProps) {
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [activeBrand, setActiveBrand] = useState(OEM_TROUBLESHOOTING[0].brand);

  const currentGuide =
    OEM_TROUBLESHOOTING.find((g) => g.brand === activeBrand) ?? OEM_TROUBLESHOOTING[0];

  const handleCopyAdb = async () => {
    try {
      await navigator.clipboard.writeText(ADB_CHECK_CMD);
      setCopiedCmd(true);
      onNotify('Copied read-only ADB check command.');
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      onNotify('Copy unavailable in this browser context.');
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1160px] px-6 pb-20 pt-8 md:px-10 animate-fade-lift">
      {/* Page Intro */}
      <div className="flex flex-col gap-5 border-b border-white/10 pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#9aa3b2]">
            Android HOME &amp; DEFAULT registration
            <span className="mx-2 text-white/25">·</span>
            No silent stock launcher fallback
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#f4f2ec] [text-wrap:balance] md:text-4xl">
            Set NEXUS TV as your permanent default launcher
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#a6afbe]">
            Follow these remote-friendly steps on your Android TV device. NEXUS TV saves
            every preference locally in Room and DataStore and never claims persistence is
            verified until actual restart tests are completed.
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
          <div className="flex items-center gap-2 text-sm font-medium text-[#f4f2ec]">
            {allTestsPassed ? (
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-amber-400" />
            )}
            <span>
              {allTestsPassed
                ? 'Persistence verified by restart tests'
                : 'Restart verification pending'}
            </span>
          </div>
          <p className="font-mono text-xs tabular-nums text-[#8f98a8]">
            {passCount} / {totalTests} scenarios marked PASS
          </p>
        </div>
      </div>

      {/* Setup Steps */}
      <section className="mt-10">
        <h2 className="font-display text-lg font-semibold text-[#f4f2ec]">
          Setup Walkthrough
        </h2>
        <div className="mt-5 divide-y divide-white/8 border-y border-white/8">
          <div className="flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <div className="text-sm font-semibold text-[#f4f2ec]">
                01. Confirm HOME &amp; DEFAULT intent filters are present
              </div>
              <p className="mt-1 text-sm text-[#9aa3b2]">
                The AndroidManifest declares{' '}
                <code className="font-mono text-xs text-[#d5dce6]">
                  android.intent.category.HOME
                </code>
                ,{' '}
                <code className="font-mono text-xs text-[#d5dce6]">
                  category.DEFAULT
                </code>
                , and{' '}
                <code className="font-mono text-xs text-[#d5dce6]">
                  category.LEANBACK_LAUNCHER
                </code>{' '}
                so Android TV recognises NEXUS TV as a system home replacement.
              </p>
            </div>
            <span className="shrink-0 font-mono text-xs text-[#b4bfd0]">
              Included in Blueprint
            </span>
          </div>

          <div className="flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <div className="text-sm font-semibold text-[#f4f2ec]">
                02. Open system Home role chooser
              </div>
              <p className="mt-1 text-sm text-[#9aa3b2]">
                On Android TV 10+ (API 29+), NEXUS TV requests{' '}
                <code className="font-mono text-xs text-[#d5dce6]">
                  RoleManager.ROLE_HOME
                </code>
                . On older firmware it opens{' '}
                <code className="font-mono text-xs text-[#d5dce6]">
                  Settings.ACTION_HOME_SETTINGS
                </code>
                . Choose NEXUS TV and select Always.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!openNativeHomeChooser()) {
                  onNotify(
                    'On Android TV this invokes RoleManager.ROLE_HOME (fallback: Settings.ACTION_HOME_SETTINGS). System settings are never changed silently.',
                  );
                }
              }}
              className="tv-focus-ring inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#f4f2ec] px-4 py-2.5 text-xs font-semibold text-[#090b10] transition-opacity hover:opacity-90 whitespace-nowrap"
            >
              <span>Open Home Chooser</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <div className="text-sm font-semibold text-[#f4f2ec]">
                03. Mark initial setup finished
              </div>
              <p className="mt-1 text-sm text-[#9aa3b2]">
                Recording this flag only dismisses the setup prompt—it does not mark
                persistence as verified. Run all five Startup Tests on the real TV
                hardware next.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleSetupComplete}
              className={`tv-focus-ring inline-flex shrink-0 items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                setupStepCompleted
                  ? 'border-white/30 bg-white/12 text-white'
                  : 'border-white/15 bg-white/[0.04] text-[#d5dce6] hover:bg-white/[0.09]'
              }`}
            >
              {setupStepCompleted && <Check className="h-3.5 w-3.5" />}
              <span>
                {setupStepCompleted ? 'Setup Marked Done' : 'Mark Setup Done'}
              </span>
            </button>
          </div>

          <div className="flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <div className="text-sm font-semibold text-[#f4f2ec]">
                04. Complete actual TV restart &amp; power-cut testing
              </div>
              <p className="mt-1 text-sm text-[#9aa3b2]">
                Verify that your TV firmware honours the default HOME selection across
                restarts, cold power cycles, temporary power loss, and APK updates.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToTests}
              className="tv-focus-ring shrink-0 rounded-lg border border-white/15 bg-white/[0.05] px-4 py-2.5 text-xs font-medium text-[#f4f2ec] transition-colors hover:bg-white/[0.11] whitespace-nowrap"
            >
              Go to Startup Tests
            </button>
          </div>
        </div>
      </section>

      {/* Firmware Override Troubleshooting */}
      <section className="mt-12">
        <div className="max-w-2xl">
          <h2 className="font-display text-lg font-semibold text-[#f4f2ec]">
            Troubleshooting TV firmware overrides
          </h2>
          <p className="mt-1 text-sm text-[#9aa3b2]">
            Some TV manufacturers restore their stock launcher on boot. Select your TV
            platform for clear, safe steps—NEXUS TV never disables protected system
            packages or silently alters system settings.
          </p>
        </div>

        {/* Segmented brand selector */}
        <div className="mt-5 flex flex-wrap gap-1.5 rounded-xl bg-white/[0.04] p-1.5 w-fit max-w-full">
          {OEM_TROUBLESHOOTING.map((guide) => {
            const active = guide.brand === activeBrand;
            return (
              <button
                key={guide.brand}
                type="button"
                onClick={() => setActiveBrand(guide.brand)}
                className={`tv-focus-ring rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#f4f2ec] text-[#090b10]'
                    : 'text-[#a6afbe] hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {guide.brand.split(' (')[0]}
              </button>
            );
          })}
        </div>

        <div className="mt-5 rounded-2xl border border-white/10 bg-[#0d1118]/80 p-6 md:p-7">
          <div className="flex flex-col gap-1">
            <h3 className="font-display text-base font-semibold text-[#f4f2ec]">
              {currentGuide.brand}
            </h3>
            <p className="text-sm text-[#9aa3b2]">Symptom: {currentGuide.symptom}</p>
          </div>

          <ol className="mt-5 space-y-3">
            {currentGuide.steps.map((step, i) => (
              <li
                key={step}
                className="flex items-start gap-3.5 text-sm leading-relaxed text-[#d5dce6]"
              >
                <span className="mt-0.5 font-mono text-xs tabular-nums text-[#7e8796]">
                  0{i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          <div className="mt-6 border-t border-white/8 pt-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#9aa3b2]">
                  Read-only verification command (check current HOME owner)
                </div>
                <code className="mt-1.5 block overflow-x-auto font-mono text-xs text-[#e2e7ef]">
                  {ADB_CHECK_CMD}
                </code>
              </div>
              <button
                type="button"
                onClick={handleCopyAdb}
                className="tv-focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-[#f4f2ec] transition-colors hover:bg-white/[0.1] whitespace-nowrap"
              >
                {copiedCmd ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedCmd ? 'Copied' : 'Copy Command'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
