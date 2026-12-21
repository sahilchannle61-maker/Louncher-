import {useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Cable,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  Plus,
  Shield,
  Sliders,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import {
  CustomCategory,
  LauncherPreferences,
  PersistedLauncherState,
  TvApp,
  TvInputSource,
} from '../types';
import {openNativeHomeChooser, openNativeSettings} from '../utils/androidBridge';
import {exportLauncherBackup, parseLauncherBackup} from '../utils/storage';

type SettingsSection =
  | 'general'
  | 'appearance'
  | 'categories'
  | 'channels'
  | 'display'
  | 'parental'
  | 'accessibility'
  | 'about';

interface SettingsViewProps {
  state: PersistedLauncherState;
  passCount: number;
  onUpdatePreferences: (patch: Partial<LauncherPreferences>) => void;
  onUpdateCategory: (categoryId: string, patch: Partial<CustomCategory>) => void;
  onMoveCategory: (categoryId: string, direction: -1 | 1) => void;
  onAddCategory: (name: string) => void;
  onDeleteCategory: (categoryId: string) => void;
  onUpdateInput: (inputId: string, patch: Partial<TvInputSource>) => void;
  onToggleAppLock: (appId: string) => void;
  onImportBackup: (nextState: PersistedLauncherState) => void;
  onOpenSetup: () => void;
  onOpenTests: () => void;
  onOpenWallpaper: () => void;
  onNotify: (msg: string) => void;
}

const SECTIONS: {id: SettingsSection; label: string}[] = [
  {id: 'general', label: 'General'},
  {id: 'appearance', label: 'Appearance'},
  {id: 'categories', label: 'Edit Categories'},
  {id: 'channels', label: 'Channels & Inputs'},
  {id: 'display', label: 'Display & Power'},
  {id: 'parental', label: 'Parental Control'},
  {id: 'accessibility', label: 'Accessibility'},
  {id: 'about', label: 'System & About'},
];

function ToggleRow({
  title,
  description,
  checked,
  onToggle,
}: {
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="min-w-0">
        <div className="text-sm font-medium text-[#f4f2ec]">{title}</div>
        <div className="mt-0.5 text-xs text-[#9ca298]">{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`tv-focus-ring relative h-7 w-12 shrink-0 rounded-full border transition-colors ${
          checked
            ? 'border-white/50 bg-[#f4f2ec]'
            : 'border-white/15 bg-white/[0.08]'
        }`}
      >
        <span
          className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full transition-transform duration-200 ${
            checked
              ? 'translate-x-[22px] bg-[#111310]'
              : 'translate-x-[3px] bg-[#c8cec4]'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsView({
  state,
  passCount,
  onUpdatePreferences,
  onUpdateCategory,
  onMoveCategory,
  onAddCategory,
  onDeleteCategory,
  onUpdateInput,
  onToggleAppLock,
  onImportBackup,
  onOpenSetup,
  onOpenTests,
  onOpenWallpaper,
  onNotify,
}: SettingsViewProps) {
  const [section, setSection] = useState<SettingsSection>('general');
  const [newCatName, setNewCatName] = useState('');
  const [pinDraft, setPinDraft] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const prefs = state.preferences;
  const sortedCategories = [...state.categories].sort((a, b) => a.order - b.order);
  const sortedApps: TvApp[] = [...state.apps].sort((a, b) => a.order - b.order);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restored = parseLauncherBackup(text);
      if (!restored) {
        onNotify('Invalid backup JSON file.');
        return;
      }
      onImportBackup(restored);
      onNotify('Backup restored successfully.');
    } catch {
      onNotify('Could not read backup file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinDraft)) {
      onNotify('PIN must be exactly 4 digits.');
      return;
    }
    onUpdatePreferences({parentalPin: pinDraft});
    setPinDraft('');
    onNotify('4-digit Parental PIN saved locally.');
  };

  const openIntentOrNotify = (key: string, label: string, apiName: string) => {
    if (openNativeSettings(key)) {
      onNotify(`Opened ${label}`);
    } else {
      onNotify(`On Android TV this launches ${apiName}.`);
    }
  };

  return (
    <div className="space-y-6 animate-fade-lift">
      <div className="border-b border-white/10 pb-5">
        <p className="text-xs font-medium text-[#a3a99f]">
          Launcher configuration
          <span className="mx-2 text-white/25">·</span>
          Saved locally across restarts &amp; updates
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#f4f2ec]">
          NEXUS Settings
        </h1>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-xl bg-white/[0.05] p-1">
        {SECTIONS.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`tv-focus-ring rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#f4f2ec] text-[#111310]'
                  : 'text-[#c0c6bc] hover:text-white hover:bg-white/[0.07]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Section Content */}
      <div className="rounded-2xl border border-white/10 bg-black/25 p-5 md:p-6">
        {section === 'general' && (
          <div className="divide-y divide-white/8">
            <div className="flex flex-col gap-3 pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-medium text-[#f4f2ec]">
                  Change default launcher
                </div>
                <div className="mt-0.5 text-xs text-[#9ca298]">
                  Opens Android HOME role chooser (RoleManager.ROLE_HOME / HOME_SETTINGS).
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (!openNativeHomeChooser()) {
                      onOpenSetup();
                    }
                  }}
                  className="tv-focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[#f4f2ec] px-4 py-2 text-xs font-semibold text-[#111310]"
                >
                  <span>Change Default</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-medium text-[#f4f2ec]">
                  Autostart on boot
                </div>
                <div className="mt-0.5 text-xs text-[#9ca298]">
                  Automatically open a preferred app or input after TV boot.
                </div>
              </div>
              <select
                value={prefs.autostartTarget}
                aria-label="Autostart on boot target"
                onChange={(e) =>
                  onUpdatePreferences({autostartTarget: e.target.value})
                }
                className="tv-focus-ring rounded-xl border border-white/12 bg-[#1a1f1b] px-3.5 py-2 text-xs text-[#f4f2ec]"
              >
                <option value="none">None (Stay on NEXUS TV Home)</option>
                <option value="last-input">Last HDMI Input (if supported)</option>
                {sortedApps.map((app) => (
                  <option key={app.id} value={app.id}>
                    App: {app.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-medium text-[#f4f2ec]">
                  Autostart delay
                </div>
                <div className="mt-0.5 text-xs text-[#9ca298]">
                  Wait before launching autostart target so Wi-Fi &amp; HDMI initialize.
                </div>
              </div>
              <div className="inline-flex rounded-xl bg-white/[0.06] p-1">
                {([0, 3, 5, 10] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => onUpdatePreferences({autostartDelaySeconds: sec})}
                    className={`tv-focus-ring rounded-lg px-3 py-1.5 font-mono text-xs ${
                      prefs.autostartDelaySeconds === sec
                        ? 'bg-[#f4f2ec] text-[#111310] font-medium'
                        : 'text-[#b5bbb1] hover:text-white'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-medium text-[#f4f2ec]">
                  Backup &amp; Restore configuration
                </div>
                <div className="mt-0.5 text-xs text-[#9ca298]">
                  Export or import wallpapers, categories, app order, inputs, and all
                  settings as a JSON file.
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    exportLauncherBackup(state);
                    onNotify('Downloaded launcher backup JSON.');
                  }}
                  className="tv-focus-ring inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-[#f4f2ec] hover:bg-white/[0.12]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="tv-focus-ring inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-[#f4f2ec] hover:bg-white/[0.12]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import JSON</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </div>
            </div>
          </div>
        )}

        {section === 'appearance' && (
          <div className="divide-y divide-white/8">
            <div className="flex flex-col gap-3 pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-medium text-[#f4f2ec]">
                  Home layout style
                </div>
                <div className="mt-0.5 text-xs text-[#9ca298]">
                  Switch between Spatial Showcase and classic horizontal Category Rows.
                </div>
              </div>
              <div className="inline-flex rounded-xl bg-white/[0.06] p-1">
                {(
                  [
                    {id: 'showcase', label: 'Showcase'},
                    {id: 'rows', label: 'Category Rows'},
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onUpdatePreferences({homeLayoutMode: mode.id})}
                    className={`tv-focus-ring rounded-lg px-3.5 py-1.5 text-xs font-medium ${
                      prefs.homeLayoutMode === mode.id
                        ? 'bg-[#f4f2ec] text-[#111310]'
                        : 'text-[#b5bbb1] hover:text-white'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-medium text-[#f4f2ec]">Wallpaper gallery</div>
                <div className="mt-0.5 text-xs text-[#9ca298]">
                  Select from 5 built-in 4K OLED backdrops or tune dimness.
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenWallpaper}
                className="tv-focus-ring rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-medium text-[#f4f2ec] hover:bg-white/[0.12]"
              >
                Open Wallpaper Gallery
              </button>
            </div>

            <ToggleRow
              title="Dynamic wallpaper by time of day"
              description="Automatically shifts OLED backdrop across morning, dusk, and night."
              checked={prefs.dynamicWallpaperByTime}
              onToggle={() =>
                onUpdatePreferences({
                  dynamicWallpaperByTime: !prefs.dynamicWallpaperByTime,
                })
              }
            />

            <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-medium text-[#f4f2ec]">
                  Card corner radius
                </div>
                <div className="mt-0.5 font-mono text-xs tabular-nums text-[#9ca298]">
                  {prefs.cardCornerRadius}px
                </div>
              </div>
              <input
                type="range"
                min={10}
                max={28}
                step={2}
                value={prefs.cardCornerRadius}
                onChange={(e) =>
                  onUpdatePreferences({cardCornerRadius: Number(e.target.value)})
                }
                aria-label="Card corner radius"
                className="w-44 accent-[#f4f2ec]"
              />
            </div>

            <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-medium text-[#f4f2ec]">Icon theme</div>
                <div className="mt-0.5 text-xs text-[#9ca298]">
                  Choose tinted mineral emblems or clean monochrome icons.
                </div>
              </div>
              <div className="inline-flex rounded-xl bg-white/[0.06] p-1">
                {(['tinted', 'monochrome'] as const).map((theme) => (
                  <button
                    key={theme}
                    type="button"
                    onClick={() => onUpdatePreferences({iconTheme: theme})}
                    className={`tv-focus-ring rounded-lg px-3.5 py-1.5 capitalize text-xs font-medium ${
                      prefs.iconTheme === theme
                        ? 'bg-[#f4f2ec] text-[#111310]'
                        : 'text-[#b5bbb1] hover:text-white'
                    }`}
                  >
                    {theme}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-medium text-[#f4f2ec]">Clock format</div>
                <div className="mt-0.5 text-xs text-[#9ca298]">
                  Displayed in the floating bottom bar and clock widgets.
                </div>
              </div>
              <div className="inline-flex rounded-xl bg-white/[0.06] p-1">
                {(['24h', '12h'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => onUpdatePreferences({clockFormat: fmt})}
                    className={`tv-focus-ring rounded-lg px-3.5 py-1.5 font-mono text-xs ${
                      prefs.clockFormat === fmt
                        ? 'bg-[#f4f2ec] text-[#111310] font-medium'
                        : 'text-[#b5bbb1] hover:text-white'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            <ToggleRow
              title="Show clock in quick bar"
              description="Toggle live clock readout on the floating launcher bar."
              checked={prefs.showClock}
              onToggle={() => onUpdatePreferences({showClock: !prefs.showClock})}
            />
            <ToggleRow
              title="Show card metadata & versions"
              description="Display app subtitle and version number on poster cards."
              checked={prefs.showAppLabels}
              onToggle={() =>
                onUpdatePreferences({showAppLabels: !prefs.showAppLabels})
              }
            />
            <ToggleRow
              title="Show floating quick bar"
              description="Keep the bottom dock visible for fast app launching and controls."
              checked={prefs.showQuickBar}
              onToggle={() =>
                onUpdatePreferences({showQuickBar: !prefs.showQuickBar})
              }
            />
          </div>
        )}

        {section === 'categories' && (
          <div className="space-y-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = newCatName.trim();
                if (!trimmed) return;
                onAddCategory(trimmed);
                setNewCatName('');
              }}
              className="flex flex-wrap items-center gap-2.5"
            >
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New category name..."
                className="tv-focus-ring w-64 rounded-xl border border-white/12 bg-white/[0.06] px-3.5 py-2 text-xs text-[#f4f2ec] placeholder:text-[#8b9288]"
              />
              <button
                type="submit"
                className="tv-focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[#f4f2ec] px-4 py-2 text-xs font-semibold text-[#111310]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Category</span>
              </button>
            </form>

            <div className="divide-y divide-white/8 border-t border-white/8">
              {sortedCategories.map((cat, idx) => (
                <div
                  key={cat.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs tabular-nums text-[#8d948a]">
                      0{idx + 1}
                    </span>
                    <input
                      type="text"
                      value={cat.name}
                      aria-label={`Rename ${cat.name}`}
                      onChange={(e) =>
                        onUpdateCategory(cat.id, {name: e.target.value})
                      }
                      className="tv-focus-ring rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-medium text-[#f4f2ec] hover:border-white/15 focus:border-white/35 focus:bg-white/[0.05]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateCategory(cat.id, {
                          sortMode: cat.sortMode === 'alpha' ? 'custom' : 'alpha',
                        })
                      }
                      className="tv-focus-ring rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-[11px] text-[#d5dad1]"
                    >
                      Sort: {cat.sortMode === 'alpha' ? 'A–Z' : 'Custom'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateCategory(cat.id, {isVisible: cat.isVisible === false})
                      }
                      aria-label={`Toggle visibility for ${cat.name}`}
                      className="tv-focus-ring flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-[#d5dad1]"
                    >
                      {cat.isVisible === false ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveCategory(cat.id, -1)}
                      aria-label={`Move ${cat.name} up`}
                      className="tv-focus-ring flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-[#d5dad1]"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveCategory(cat.id, 1)}
                      aria-label={`Move ${cat.name} down`}
                      className="tv-focus-ring flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-[#d5dad1]"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    {sortedCategories.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteCategory(cat.id)}
                        aria-label={`Delete ${cat.name}`}
                        className="tv-focus-ring flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'channels' && (
          <div className="space-y-6">
            <div className="divide-y divide-white/8">
              <ToggleRow
                title="Show Watch Next / Featured row"
                description="Display the primary spotlight row on Home."
                checked={prefs.showWatchNextRow}
                onToggle={() =>
                  onUpdatePreferences({showWatchNextRow: !prefs.showWatchNextRow})
                }
              />
              <ToggleRow
                title="Show HDMI & TV Inputs row"
                description="Display hardware input shortcuts in Category Rows view."
                checked={prefs.showInputsRow}
                onToggle={() =>
                  onUpdatePreferences({showInputsRow: !prefs.showInputsRow})
                }
              />
              <ToggleRow
                title="Show India Live TV shortcut row"
                description="Include official free-to-air Indian channels row in Category Rows."
                checked={prefs.showLiveIndiaRow}
                onToggle={() =>
                  onUpdatePreferences({showLiveIndiaRow: !prefs.showLiveIndiaRow})
                }
              />
              <ToggleRow
                title="Show Free Movies shortcut row"
                description="Include official free full-movie hubs row in Category Rows."
                checked={prefs.showFreeMoviesRow}
                onToggle={() =>
                  onUpdatePreferences({showFreeMoviesRow: !prefs.showFreeMoviesRow})
                }
              />
            </div>

            <div className="border-t border-white/10 pt-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#f4f2ec]">
                <Cable className="h-4 w-4 text-[#b5bbb1]" />
                <span>HDMI &amp; External Inputs</span>
              </div>
              <div className="divide-y divide-white/8">
                {state.inputs.map((inp) => (
                  <div
                    key={inp.id}
                    className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="text"
                        value={inp.label}
                        onChange={(e) =>
                          onUpdateInput(inp.id, {label: e.target.value})
                        }
                        aria-label={`Label for ${inp.port}`}
                        className="tv-focus-ring w-44 rounded-lg border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-[#f4f2ec]"
                      />
                      <span className="text-xs text-[#9ca298]">{inp.port}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateInput(inp.id, {isVisible: !inp.isVisible})
                      }
                      className={`tv-focus-ring rounded-lg border px-3 py-1.5 text-xs ${
                        inp.isVisible
                          ? 'border-white/30 bg-white/14 text-white'
                          : 'border-white/12 bg-white/[0.04] text-[#9ca298]'
                      }`}
                    >
                      {inp.isVisible ? 'Visible' : 'Hidden'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'display' && (
          <div className="divide-y divide-white/8">
            {[
              {
                key: 'display',
                title: 'Display & HDR settings',
                desc: 'Delegates safely to Android TV system display panel.',
                api: 'Settings.ACTION_DISPLAY_SETTINGS',
              },
              {
                key: 'sound',
                title: 'Sound & eARC output',
                desc: 'Delegates to system audio output preferences.',
                api: 'Settings.ACTION_SOUND_SETTINGS',
              },
              {
                key: 'sleep',
                title: 'Ambient screensaver & sleep',
                desc: 'Opens Android DreamService screensaver preferences.',
                api: 'Settings.ACTION_DREAM_SETTINGS',
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="text-sm font-medium text-[#f4f2ec]">{item.title}</div>
                  <div className="mt-0.5 text-xs text-[#9ca298]">{item.desc}</div>
                </div>
                <button
                  type="button"
                  onClick={() => openIntentOrNotify(item.key, item.title, item.api)}
                  className="tv-focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-[#f4f2ec] hover:bg-white/[0.12]"
                >
                  <span>Open</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}

            <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-medium text-[#f4f2ec]">
                  Idle screensaver timeout preference
                </div>
                <div className="mt-0.5 text-xs text-[#9ca298]">
                  Saved preference for Android DreamService trigger timing.
                </div>
              </div>
              <div className="inline-flex rounded-xl bg-white/[0.06] p-1">
                {([0, 5, 10, 15, 30] as const).map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() =>
                      onUpdatePreferences({idleScreensaverMinutes: mins})
                    }
                    className={`tv-focus-ring rounded-lg px-3 py-1.5 font-mono text-xs ${
                      prefs.idleScreensaverMinutes === mins
                        ? 'bg-[#f4f2ec] text-[#111310] font-medium'
                        : 'text-[#b5bbb1] hover:text-white'
                    }`}
                  >
                    {mins === 0 ? 'Off' : `${mins}m`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'parental' && (
          <div className="space-y-6">
            <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.08]">
                  <Shield className="h-5 w-5 text-[#e6e9e2]" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-[#f4f2ec]">
                    Parental PIN {prefs.parentalPin ? '(Enabled)' : '(Not set)'}
                  </div>
                  <div className="mt-0.5 text-xs text-[#9ca298]">
                    Stored locally to guard settings, edit mode, and locked apps.
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <form onSubmit={handleSavePin} className="flex items-center gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={pinDraft}
                    onChange={(e) =>
                      setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="4-digit PIN"
                    aria-label="Set 4-digit Parental PIN"
                    className="tv-focus-ring w-32 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2 font-mono text-xs text-[#f4f2ec] placeholder:text-[#8b9288]"
                  />
                  <button
                    type="submit"
                    className="tv-focus-ring rounded-xl bg-[#f4f2ec] px-3.5 py-2 text-xs font-semibold text-[#111310]"
                  >
                    {prefs.parentalPin ? 'Update' : 'Set PIN'}
                  </button>
                </form>
                {prefs.parentalPin && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdatePreferences({
                        parentalPin: null,
                        lockSettingsWithPin: false,
                        lockEditModeWithPin: false,
                      });
                      onNotify('Parental PIN cleared.');
                    }}
                    className="tv-focus-ring rounded-xl border border-white/14 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/15"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="divide-y divide-white/8">
              <ToggleRow
                title="Lock Settings behind PIN"
                description="Requires 4-digit PIN before opening NEXUS Settings."
                checked={Boolean(prefs.parentalPin && prefs.lockSettingsWithPin)}
                onToggle={() => {
                  if (!prefs.parentalPin) {
                    onNotify('Set a 4-digit PIN above first.');
                    return;
                  }
                  onUpdatePreferences({
                    lockSettingsWithPin: !prefs.lockSettingsWithPin,
                  });
                }}
              />
              <ToggleRow
                title="Lock Edit Layout behind PIN"
                description="Prevents kids or guests from reordering or hiding apps."
                checked={Boolean(prefs.parentalPin && prefs.lockEditModeWithPin)}
                onToggle={() => {
                  if (!prefs.parentalPin) {
                    onNotify('Set a 4-digit PIN above first.');
                    return;
                  }
                  onUpdatePreferences({
                    lockEditModeWithPin: !prefs.lockEditModeWithPin,
                  });
                }}
              />
            </div>

            <div className="border-t border-white/10 pt-5">
              <div className="mb-3 text-sm font-semibold text-[#f4f2ec]">
                Lock individual applications
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {sortedApps.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      if (!prefs.parentalPin) {
                        onNotify('Set a 4-digit PIN above first.');
                        return;
                      }
                      onToggleAppLock(app.id);
                    }}
                    className={`tv-focus-ring flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                      app.isLocked
                        ? 'border-amber-400/45 bg-amber-400/12 text-amber-100'
                        : 'border-white/10 bg-white/[0.04] text-[#d5dad1] hover:bg-white/[0.09]'
                    }`}
                  >
                    <span className="truncate font-medium">{app.name}</span>
                    {app.isLocked ? (
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Unlock className="h-3.5 w-3.5 shrink-0 opacity-60" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'accessibility' && (
          <div className="divide-y divide-white/8">
            <ToggleRow
              title="Smooth focus zoom & lift"
              description="GPU-composited scale animation when navigating cards with D-Pad."
              checked={prefs.smoothFocusMotion}
              onToggle={() =>
                onUpdatePreferences({smoothFocusMotion: !prefs.smoothFocusMotion})
              }
            />

            <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-medium text-[#f4f2ec]">
                  Animation speed
                </div>
                <div className="mt-0.5 text-xs text-[#9ca298]">
                  Controls transition snappiness on low-power TV hardware.
                </div>
              </div>
              <div className="inline-flex rounded-xl bg-white/[0.06] p-1">
                {(['snappy', 'balanced', 'reduced'] as const).map((speed) => (
                  <button
                    key={speed}
                    type="button"
                    onClick={() => onUpdatePreferences({animationSpeed: speed})}
                    className={`tv-focus-ring rounded-lg px-3.5 py-1.5 capitalize text-xs font-medium ${
                      prefs.animationSpeed === speed
                        ? 'bg-[#f4f2ec] text-[#111310]'
                        : 'text-[#b5bbb1] hover:text-white'
                    }`}
                  >
                    {speed}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-medium text-[#f4f2ec]">
                  Focus ring visibility
                </div>
                <div className="mt-0.5 text-xs text-[#9ca298]">
                  High-contrast luminous ring recommended for 10-foot TV viewing.
                </div>
              </div>
              <div className="inline-flex rounded-xl bg-white/[0.06] p-1">
                {(['subtle', 'strong'] as const).map((str) => (
                  <button
                    key={str}
                    type="button"
                    onClick={() => onUpdatePreferences({focusBorderStrength: str})}
                    className={`tv-focus-ring rounded-lg px-3.5 py-1.5 capitalize text-xs font-medium ${
                      prefs.focusBorderStrength === str
                        ? 'bg-[#f4f2ec] text-[#111310]'
                        : 'text-[#b5bbb1] hover:text-white'
                    }`}
                  >
                    {str}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 text-xs leading-relaxed text-[#9ca298]">
              <Sliders className="mr-1.5 inline h-3.5 w-3.5" />
              Physical TV Remote Mapping: Arrows move focus geometrically across Sidebar,
              Hero, Rows, Grid, and Quick Bar · Enter/OK selects · Back/Escape closes
              modals or returns Home.
            </div>
          </div>
        )}

        {section === 'about' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 border-b border-white/10 pb-5 sm:grid-cols-3">
              <div>
                <div className="text-xs text-[#9ca298]">Launcher</div>
                <div className="mt-1 font-display text-base font-semibold text-[#f4f2ec]">
                  NEXUS TV
                </div>
              </div>
              <div>
                <div className="text-xs text-[#9ca298]">Persistence schema</div>
                <div className="mt-1 font-mono text-base tabular-nums text-[#f4f2ec]">
                  v{state.schemaVersion} (Room/DataStore spec)
                </div>
              </div>
              <div>
                <div className="text-xs text-[#9ca298]">Startup verification</div>
                <div className="mt-1 font-mono text-base tabular-nums text-[#f4f2ec]">
                  {passCount} / {state.startupTests.length} PASS
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {id: 'wifi', label: 'Wi-Fi settings'},
                {id: 'bluetooth', label: 'Bluetooth settings'},
                {id: 'storage', label: 'Storage info'},
                {id: 'device-info', label: 'Device info'},
                {id: 'apps', label: 'Installed apps'},
                {id: 'date-time', label: 'Date & time'},
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => openIntentOrNotify(s.id, s.label, `Settings.${s.id}`)}
                  className="tv-focus-ring flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs font-medium text-[#f4f2ec] hover:bg-white/[0.1]"
                >
                  <span>{s.label}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#a3a99f]" />
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onOpenSetup}
                className="tv-focus-ring rounded-xl border border-white/14 bg-white/[0.06] px-4 py-2 text-xs font-medium text-[#f4f2ec] hover:bg-white/[0.12]"
              >
                Open Default Setup
              </button>
              <button
                type="button"
                onClick={onOpenTests}
                className="tv-focus-ring rounded-xl border border-white/14 bg-white/[0.06] px-4 py-2 text-xs font-medium text-[#f4f2ec] hover:bg-white/[0.12]"
              >
                Open Startup Tests
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
