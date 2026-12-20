import {AlertTriangle, CheckCircle2, RefreshCw, XCircle} from 'lucide-react';
import {StartupTestScenario, StartupTestStatus} from '../types';

interface StartupTestsViewProps {
  scenarios: StartupTestScenario[];
  reloadCount: number;
  lastLoadedAt: string;
  onUpdateStatus: (id: StartupTestScenario['id'], status: StartupTestStatus) => void;
  onUpdateNotes: (id: StartupTestScenario['id'], notes: string) => void;
  onResetAllTests: () => void;
  onSimulateReload: () => void;
}

export function StartupTestsView({
  scenarios,
  reloadCount,
  lastLoadedAt,
  onUpdateStatus,
  onUpdateNotes,
  onResetAllTests,
  onSimulateReload,
}: StartupTestsViewProps) {
  const passCount = scenarios.filter((s) => s.status === 'pass').length;
  const failCount = scenarios.filter((s) => s.status === 'fail').length;
  const untestedCount = scenarios.filter((s) => s.status === 'untested').length;
  const allPassed = passCount === scenarios.length;

  const formattedLoadTime = new Date(lastLoadedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="mx-auto w-full max-w-[1160px] px-6 pb-20 pt-8 md:px-10 animate-fade-lift">
      {/* Header */}
      <div className="flex flex-col gap-5 border-b border-white/10 pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#9aa3b2]">
            Hardware restart checklist
            <span className="mx-2 text-white/25">·</span>
            Session load #{reloadCount}
            <span className="mx-2 text-white/25">·</span>
            Restored at <span className="font-mono tabular-nums">{formattedLoadTime}</span>
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#f4f2ec] [text-wrap:balance] md:text-4xl">
            Startup &amp; persistence test report
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#a6afbe]">
            Every scenario begins as untested. Record PASS or FAIL only after completing
            the actual test on your TV hardware.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onSimulateReload}
            className="tv-focus-ring inline-flex items-center gap-2 rounded-lg bg-[#f4f2ec] px-4 py-2.5 text-xs font-semibold text-[#090b10] transition-opacity hover:opacity-90 whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reload &amp; Verify Layout</span>
          </button>
          <button
            type="button"
            onClick={onResetAllTests}
            className="tv-focus-ring rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-[#d5dce6] transition-colors hover:bg-white/[0.09] whitespace-nowrap"
          >
            Reset Report
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="mt-8 grid grid-cols-2 gap-6 border-b border-white/10 pb-8 md:grid-cols-4">
        <div>
          <div className="text-xs text-[#8f98a8]">Overall status</div>
          <div className="mt-1.5 flex items-center gap-2 font-display text-lg font-semibold text-[#f4f2ec]">
            {allPassed ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                <span>Verified</span>
              </>
            ) : failCount > 0 ? (
              <>
                <XCircle className="h-4 w-4 text-rose-400" />
                <span>Needs Review</span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                <span>Unverified</span>
              </>
            )}
          </div>
        </div>

        <div>
          <div className="text-xs text-[#8f98a8]">Passed</div>
          <div className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#f4f2ec]">
            {passCount}
          </div>
        </div>

        <div>
          <div className="text-xs text-[#8f98a8]">Failed</div>
          <div className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#f4f2ec]">
            {failCount}
          </div>
        </div>

        <div>
          <div className="text-xs text-[#8f98a8]">Not tested</div>
          <div className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#f4f2ec]">
            {untestedCount}
          </div>
        </div>
      </div>

      {/* Scenarios List */}
      <div className="mt-6 divide-y divide-white/8">
        {scenarios.map((scenario, idx) => {
          const testedLabel = scenario.testedAt
            ? new Date(scenario.testedAt).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Not yet recorded';

          return (
            <div key={scenario.id} className="py-7">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="max-w-2xl space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-mono text-xs tabular-nums text-[#7e8796]">
                      0{idx + 1}
                    </span>
                    <h2 className="font-display text-base font-semibold text-[#f4f2ec]">
                      {scenario.title}
                    </h2>
                    <span className="text-xs text-[#6e7787]">·</span>
                    <span
                      className={`text-xs font-medium ${
                        scenario.status === 'pass'
                          ? 'text-emerald-400'
                          : scenario.status === 'fail'
                            ? 'text-rose-400'
                            : 'text-[#9aa3b2]'
                      }`}
                    >
                      {scenario.status === 'pass'
                        ? 'PASS'
                        : scenario.status === 'fail'
                          ? 'FAIL'
                          : 'UNTESTED'}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-[#a6afbe]">
                    {scenario.procedure}
                  </p>
                  <p className="text-xs leading-relaxed text-[#848d9d]">
                    Expected: {scenario.expectedOutcome}
                  </p>
                </div>

                {/* Segmented Result Buttons */}
                <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
                  <div className="inline-flex rounded-lg bg-white/[0.04] p-1">
                    {(['untested', 'pass', 'fail'] as StartupTestStatus[]).map((state) => {
                      const active = scenario.status === state;
                      const label =
                        state === 'untested'
                          ? 'Untested'
                          : state === 'pass'
                            ? 'PASS'
                            : 'FAIL';

                      return (
                        <button
                          key={state}
                          type="button"
                          onClick={() => onUpdateStatus(scenario.id, state)}
                          className={`tv-focus-ring rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                            active
                              ? state === 'pass'
                                ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                                : state === 'fail'
                                  ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/40'
                                  : 'bg-white/14 text-white'
                              : 'text-[#9aa3b2] hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-[#7e8796]">
                    {testedLabel}
                  </span>
                </div>
              </div>

              <div className="mt-4 max-w-2xl">
                <input
                  type="text"
                  value={scenario.notes}
                  onChange={(e) => onUpdateNotes(scenario.id, e.target.value)}
                  placeholder="Optional observation note (TV model, firmware build, behavior after boot)..."
                  aria-label={`Observation note for ${scenario.title}`}
                  className="tv-focus-ring w-full rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-[#f4f2ec] placeholder:text-[#6e7787] focus:border-white/30"
                />
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-6 text-xs leading-relaxed text-[#7e8796]">
        Note: Clicking “Reload &amp; Verify Layout” reloads this browser preview so you
        can confirm wallpapers, app arrangement, custom categories, favourites, hidden
        apps, and preferences survive a restart without resetting. Real Android TV
        hardware testing is still required to confirm firmware HOME persistence.
      </p>
    </div>
  );
}
