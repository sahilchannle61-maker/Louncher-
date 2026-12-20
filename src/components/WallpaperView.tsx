import {Eye} from 'lucide-react';
import {WALLPAPERS} from '../data/defaults';
import {LauncherPreferences, TvApp} from '../types';

interface WallpaperViewProps {
  preferences: LauncherPreferences;
  hiddenApps: TvApp[];
  onUpdatePreferences: (patch: Partial<LauncherPreferences>) => void;
  onRestoreHidden: (appId: string) => void;
}

export function WallpaperView({
  preferences,
  hiddenApps,
  onUpdatePreferences,
  onRestoreHidden,
}: WallpaperViewProps) {
  return (
    <div className="space-y-8 animate-fade-lift">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs font-medium text-[#a3a99f]">
          Display &amp; local preferences
          <span className="mx-2 text-white/25">·</span>
          Saved across reloads &amp; restarts
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#f4f2ec]">
          Wallpaper &amp; appearance
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#aeb4aa]">
          Choose an ambient OLED backdrop and tune scrim contrast, clock format, and
          card labels. Preferences are preserved automatically in local storage.
        </p>
      </div>

      {/* 5 Generated Wallpaper Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {WALLPAPERS.map((wp) => {
          const active = wp.id === preferences.wallpaperId;
          return (
            <button
              key={wp.id}
              type="button"
              onClick={() => onUpdatePreferences({wallpaperId: wp.id})}
              className={`tv-focus-ring group relative overflow-hidden rounded-2xl text-left transition-all duration-200 ${
                active
                  ? 'ring-2 ring-[#f4f2ec] ring-offset-2 ring-offset-[#141714]'
                  : 'ring-1 ring-white/12 hover:ring-white/40'
              }`}
            >
              <div
                className="aspect-[16/9] w-full overflow-hidden"
                style={{background: wp.fallbackGradient}}
              >
                <img
                  src={wp.imageUrl}
                  alt={wp.name}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                  className="h-full w-full object-cover transition-transform duration-500 tv-ease group-hover:scale-105"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/15 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4">
                <div>
                  <div className="font-display text-sm font-semibold text-[#f4f2ec]">
                    {wp.name}
                  </div>
                  <div className="text-[11px] text-[#c4cabf]">{wp.region}</div>
                </div>
                {active && (
                  <span className="text-[11px] font-medium text-[#f4f2ec]">Active</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Appearance Controls */}
      <div className="grid grid-cols-1 gap-6 border-t border-white/10 pt-7 md:grid-cols-3">
        <div>
          <div className="text-sm font-medium text-[#f4f2ec]">Scrim dimness</div>
          <p className="mt-1 text-xs text-[#9ca298]">
            Controls contrast darkness behind the floating glass shell.
          </p>
          <input
            type="range"
            min={0.35}
            max={0.85}
            step={0.05}
            value={preferences.wallpaperDimness}
            onChange={(e) =>
              onUpdatePreferences({wallpaperDimness: parseFloat(e.target.value)})
            }
            aria-label="Wallpaper contrast dimness"
            className="mt-3 w-full accent-[#f4f2ec]"
          />
        </div>

        <div>
          <div className="text-sm font-medium text-[#f4f2ec]">Clock format</div>
          <p className="mt-1 text-xs text-[#9ca298]">
            Applies to the header and bottom launcher bar.
          </p>
          <div className="mt-3 inline-flex rounded-xl bg-white/[0.06] p-1">
            {(['24h', '12h'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => onUpdatePreferences({clockFormat: fmt})}
                className={`tv-focus-ring rounded-lg px-4 py-2 font-mono text-xs transition-colors ${
                  preferences.clockFormat === fmt
                    ? 'bg-[#f4f2ec] text-[#111310] font-medium'
                    : 'text-[#b5bbb1] hover:text-white'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-sm font-medium text-[#f4f2ec]">Card metadata</div>
          <p className="mt-1 text-xs text-[#9ca298]">
            Show app subtitle &amp; version lines below posters.
          </p>
          <button
            type="button"
            onClick={() =>
              onUpdatePreferences({showAppLabels: !preferences.showAppLabels})
            }
            className="tv-focus-ring mt-3 rounded-xl border border-white/14 bg-white/[0.06] px-4 py-2 text-xs font-medium text-[#f4f2ec] transition-colors hover:bg-white/[0.12]"
          >
            Metadata: {preferences.showAppLabels ? 'Shown' : 'Minimal'}
          </button>
        </div>
      </div>

      {/* Hidden Apps Recovery */}
      {hiddenApps.length > 0 && (
        <div className="border-t border-white/10 pt-7">
          <h2 className="font-display text-base font-semibold text-[#f4f2ec]">
            Hidden applications ({hiddenApps.length})
          </h2>
          <p className="mt-1 text-xs text-[#9ca298]">
            Restore any hidden app with its original category and order intact.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {hiddenApps.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => onRestoreHidden(app.id)}
                className="tv-focus-ring inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.06] px-4 py-2.5 text-xs font-medium text-[#f4f2ec] transition-colors hover:bg-white/[0.14]"
              >
                <Eye className="h-3.5 w-3.5 text-[#c0c6bc]" />
                <span>Restore {app.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
