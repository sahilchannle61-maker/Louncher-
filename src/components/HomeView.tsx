import {useMemo, useState} from 'react';
import {
  Cable,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Film,
  Heart,
  Lock,
  Play,
  Plus,
  SlidersHorizontal,
  Tv,
} from 'lucide-react';
import {FREE_MOVIE_SOURCES, INDIA_LIVE_CHANNELS} from '../data/indiaContent';
import {
  CustomCategory,
  LauncherPreferences,
  TvApp,
  TvInputSource,
} from '../types';
import {AppEmblem} from './AppEmblem';

const ARTWORK_BY_ICON: Record<string, string> = {
  cinema: '/src/assets/images/tv_poster_cinema_1797793583303.jpg',
  streams: '/src/assets/images/tv_poster_horizon_1797793584578.jpg',
  live: '/src/assets/images/wallpaper_nordic_fjord_1797791064124.jpg',
  music: '/src/assets/images/tv_poster_music_1797793584235.jpg',
  sports: '/src/assets/images/tv_poster_sports_1797793583684.jpg',
  gallery: '/src/assets/images/wallpaper_alpine_dusk_1797791062667.jpg',
  player: '/src/assets/images/wallpaper_basalt_coast_1797791066408.jpg',
  files: '/src/assets/images/wallpaper_midnight_dunes_1797791064289.jpg',
  browser: '/src/assets/images/tv_poster_horizon_1797793584578.jpg',
  cast: '/src/assets/images/wallpaper_nordic_fjord_1797791064124.jpg',
  podcast: '/src/assets/images/tv_poster_music_1797793584235.jpg',
  games: '/src/assets/images/tv_poster_sports_1797793583684.jpg',
  news: '/src/assets/images/wallpaper_basalt_coast_1797791066408.jpg',
  weather: '/src/assets/images/wallpaper_misty_cedar_1797791064533.jpg',
};

const INDIA_ART = [
  '/src/assets/images/wallpaper_alpine_dusk_1797791062667.jpg',
  '/src/assets/images/tv_poster_sports_1797793583684.jpg',
  '/src/assets/images/wallpaper_nordic_fjord_1797791064124.jpg',
  '/src/assets/images/wallpaper_basalt_coast_1797791066408.jpg',
  '/src/assets/images/wallpaper_midnight_dunes_1797791064289.jpg',
];

const MOVIE_ART = [
  '/src/assets/images/tv_poster_cinema_1797793583303.jpg',
  '/src/assets/images/tv_poster_horizon_1797793584578.jpg',
  '/src/assets/images/tv_poster_music_1797793584235.jpg',
  '/src/assets/images/wallpaper_misty_cedar_1797791064533.jpg',
  '/src/assets/images/wallpaper_alpine_dusk_1797791062667.jpg',
];

interface HomeViewProps {
  apps: TvApp[];
  categories: CustomCategory[];
  inputs: TvInputSource[];
  preferences: LauncherPreferences;
  searchQuery: string;
  allTestsPassed: boolean;
  isEditing: boolean;
  focusedAppId: string | null;
  onFocusApp: (appId: string) => void;
  onRequestToggleEdit: () => void;
  onUpdatePreferences: (patch: Partial<LauncherPreferences>) => void;
  onMoveApp: (appId: string, direction: -1 | 1) => void;
  onToggleFavorite: (appId: string) => void;
  onToggleHidden: (appId: string) => void;
  onChangeAppCategory: (appId: string, categoryId: string) => void;
  onAddCategory: (name: string) => void;
  onOpenSetup: () => void;
  onOpenLiveIndia: () => void;
  onOpenFreeMovies: () => void;
  onSelectInput: (input: TvInputSource) => void;
  onLaunchApp: (app: TvApp) => void;
}

export function HomeView({
  apps,
  categories,
  inputs,
  preferences,
  searchQuery,
  allTestsPassed,
  isEditing,
  focusedAppId,
  onFocusApp,
  onRequestToggleEdit,
  onUpdatePreferences,
  onMoveApp,
  onToggleFavorite,
  onToggleHidden,
  onChangeAppCategory,
  onAddCategory,
  onOpenSetup,
  onOpenLiveIndia,
  onOpenFreeMovies,
  onSelectInput,
  onLaunchApp,
}: HomeViewProps) {
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const sortedApps = useMemo(
    () => [...apps].sort((a, b) => a.order - b.order),
    [apps],
  );

  const visibleApps = useMemo(() => {
    const base = sortedApps.filter((a) => !a.isHidden);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.subtitle.toLowerCase().includes(q) ||
        a.packageName.toLowerCase().includes(q),
    );
  }, [sortedApps, searchQuery]);

  const favoriteApps = useMemo(
    () => visibleApps.filter((a) => a.isFavorite),
    [visibleApps],
  );

  const sortedVisibleCategories = useMemo(
    () =>
      [...categories]
        .sort((a, b) => a.order - b.order)
        .filter((c) => c.isVisible !== false),
    [categories],
  );

  const visibleInputs = useMemo(() => inputs.filter((i) => i.isVisible), [inputs]);

  const heroApp =
    visibleApps.find((a) => a.id === focusedAppId) ??
    favoriteApps[0] ??
    visibleApps[0] ??
    null;

  const getCategoryLabel = (categoryId: string) =>
    categories.find((c) => c.id === categoryId)?.name ?? 'App';

  const iconColor = (accent: string) =>
    preferences.iconTheme === 'monochrome' ? '#f5f5f7' : accent;

  const radiusStyle = {borderRadius: `${preferences.cardCornerRadius}px`};
  const tileMotion = preferences.smoothFocusMotion ? 'tv-tile' : '';

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    onAddCategory(trimmed);
    setNewCategoryName('');
    setShowNewCategory(false);
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 pb-24 md:px-14">
      {/* Open, Breathing Apple TV 4K Hero Stage */}
      {preferences.showWatchNextRow && heroApp && !searchQuery.trim() && (
        <section
          aria-label="Featured spotlight"
          className="flex min-h-[42vh] flex-col justify-end pb-12 pt-28 md:min-h-[48vh] md:pb-14 animate-fade-lift"
        >
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-white/75">
              <span>{getCategoryLabel(heroApp.categoryId)}</span>
              <span className="text-white/30">·</span>
              <span>{heroApp.subtitle}</span>
              <span className="text-white/30">·</span>
              <span className="font-mono tabular-nums text-white/60">
                v{heroApp.version}
              </span>
              {heroApp.isLocked && (
                <>
                  <span className="text-white/30">·</span>
                  <span className="inline-flex items-center gap-1 text-amber-200">
                    <Lock className="h-3 w-3" /> Locked
                  </span>
                </>
              )}
            </div>

            <h1 className="mt-3 font-display text-[clamp(2.6rem,5.4vw,4.5rem)] font-semibold leading-[1.03] tracking-[-0.03em] text-white [text-wrap:balance]">
              {heroApp.name}
            </h1>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-tv-default="true"
                onClick={() => onLaunchApp(heroApp)}
                className="tv-focus-ring inline-flex items-center gap-2.5 rounded-full bg-white px-7 py-3 text-sm font-semibold text-[#050608] shadow-xl transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Open App</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(heroApp.id)}
                className="tv-focus-ring inline-flex items-center gap-2 rounded-full bg-white/[0.14] px-6 py-3 text-sm font-medium text-white backdrop-blur-xl transition-colors hover:bg-white/[0.22]"
              >
                <Heart
                  className={`h-4 w-4 ${heroApp.isFavorite ? 'fill-current' : ''}`}
                />
                <span>{heroApp.isFavorite ? 'Saved' : 'Favourite'}</span>
              </button>

              {!allTestsPassed && (
                <button
                  type="button"
                  onClick={onOpenSetup}
                  className="tv-focus-ring ml-1 rounded-full px-3 py-2 text-xs text-white/60 transition-colors hover:text-white"
                >
                  Setup guide
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Search Results Mode */}
      {searchQuery.trim() && (
        <section className="pt-28 pb-10 animate-fade-lift">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
            Results for “{searchQuery.trim()}”
          </h1>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {visibleApps.map((app) => (
              <button
                key={app.id}
                type="button"
                onFocus={() => onFocusApp(app.id)}
                onClick={() => onLaunchApp(app)}
                style={radiusStyle}
                className={`tv-focus-ring ${tileMotion} group relative aspect-[16/10] w-full overflow-hidden bg-[#111318] text-left`}
              >
                <img
                  src={ARTWORK_BY_ICON[app.icon] ?? INDIA_ART[0]}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <div className="truncate font-display text-base font-semibold text-white">
                    {app.name}
                  </div>
                  <div className="truncate text-xs text-white/70">{app.subtitle}</div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Main Favourite Apps Row (Clean Widescreen Cinema Tiles) */}
      {!searchQuery.trim() && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold tracking-tight text-white/95">
              {isEditing ? 'Arrange Apps' : 'Favourites'}
            </h2>
            <div className="flex items-center gap-2">
              {isEditing && (
                <button
                  type="button"
                  onClick={() => setShowNewCategory((v) => !v)}
                  className="tv-focus-ring inline-flex items-center gap-1.5 rounded-full bg-white/[0.1] px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md hover:bg-white/[0.18]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Category</span>
                </button>
              )}
              <button
                type="button"
                onClick={onRequestToggleEdit}
                className={`tv-focus-ring inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium backdrop-blur-md transition-colors ${
                  isEditing
                    ? 'bg-white text-[#050608]'
                    : 'bg-white/[0.08] text-white/80 hover:bg-white/[0.16] hover:text-white'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{isEditing ? 'Done' : 'Edit'}</span>
              </button>
            </div>
          </div>

          {showNewCategory && isEditing && (
            <form
              onSubmit={handleCreateCategory}
              className="animate-fade-lift flex flex-wrap items-center gap-2 rounded-2xl bg-black/55 p-3 backdrop-blur-xl w-fit"
            >
              <input
                type="text"
                autoFocus
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="New category name"
                className="tv-focus-ring w-56 rounded-xl border border-white/15 bg-white/[0.08] px-3.5 py-2 text-xs text-white placeholder:text-white/45"
              />
              <button
                type="submit"
                className="tv-focus-ring rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#050608]"
              >
                Create
              </button>
            </form>
          )}

          {/* Favourite / Editable Grid */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {(isEditing ? visibleApps : favoriteApps).map((app) => (
              <div key={app.id} className="flex flex-col">
                <button
                  type="button"
                  data-focused={focusedAppId === app.id && !isEditing ? 'true' : 'false'}
                  onFocus={() => onFocusApp(app.id)}
                  onMouseEnter={() => onFocusApp(app.id)}
                  onClick={() => {
                    if (!isEditing) onLaunchApp(app);
                  }}
                  style={radiusStyle}
                  className={`tv-focus-ring ${tileMotion} group relative aspect-[16/9] w-full overflow-hidden bg-[#101218] text-left`}
                >
                  <img
                    src={ARTWORK_BY_ICON[app.icon] ?? INDIA_ART[0]}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                    className="h-full w-full object-cover transition-transform duration-700 tv-ease group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/10" />

                  <div className="absolute left-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-lg bg-black/45 backdrop-blur-md">
                    <AppEmblem
                      icon={app.icon}
                      color={iconColor(app.accentLine)}
                      size={16}
                    />
                  </div>

                  {app.isLocked && (
                    <Lock className="absolute right-3.5 top-4 h-3.5 w-3.5 text-amber-200" />
                  )}

                  <div className="absolute inset-x-0 bottom-0 p-3.5">
                    <div className="truncate font-display text-sm font-semibold tracking-tight text-white">
                      {app.name}
                    </div>
                    {preferences.showAppLabels && (
                      <div className="truncate text-[11px] text-white/70">
                        {app.subtitle}
                      </div>
                    )}
                  </div>
                </button>

                {isEditing && (
                  <div className="mt-2 flex flex-wrap items-center gap-1 rounded-xl bg-black/55 p-1.5 backdrop-blur-md">
                    <button
                      type="button"
                      onClick={() => onMoveApp(app.id, -1)}
                      aria-label={`Move ${app.name} left`}
                      className="tv-focus-ring flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.08] text-white hover:bg-white/[0.2]"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveApp(app.id, 1)}
                      aria-label={`Move ${app.name} right`}
                      className="tv-focus-ring flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.08] text-white hover:bg-white/[0.2]"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(app.id)}
                      aria-label={`Toggle favourite ${app.name}`}
                      className={`tv-focus-ring flex h-7 w-7 items-center justify-center rounded-lg ${
                        app.isFavorite
                          ? 'bg-white text-[#050608]'
                          : 'bg-white/[0.08] text-white/75'
                      }`}
                    >
                      <Heart
                        className={`h-3 w-3 ${app.isFavorite ? 'fill-current' : ''}`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleHidden(app.id)}
                      aria-label={`Hide ${app.name}`}
                      className="tv-focus-ring flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.08] text-white/75 hover:text-white"
                    >
                      <EyeOff className="h-3 w-3" />
                    </button>
                    <select
                      value={app.categoryId}
                      aria-label={`Category for ${app.name}`}
                      onChange={(e) => onChangeAppCategory(app.id, e.target.value)}
                      className="tv-focus-ring h-7 min-w-0 flex-1 rounded-lg bg-white/[0.1] px-1.5 text-[10px] text-white"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id} className="bg-[#111318]">
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* India Live TV Strip */}
      {!searchQuery.trim() && !isEditing && preferences.showLiveIndiaRow && (
        <section className="mt-12 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold tracking-tight text-white/95">
              India Live TV
            </h2>
            <button
              type="button"
              onClick={onOpenLiveIndia}
              className="tv-focus-ring inline-flex items-center gap-1 text-xs font-medium text-white/65 transition-colors hover:text-white"
            >
              <span>See all</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2 pt-1">
            {INDIA_LIVE_CHANNELS.slice(0, 6).map((ch, idx) => (
              <a
                key={ch.id}
                href={ch.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={radiusStyle}
                className={`tv-focus-ring ${tileMotion} group relative aspect-[16/9] w-[260px] shrink-0 overflow-hidden bg-[#101218] text-left`}
              >
                <img
                  src={INDIA_ART[idx % INDIA_ART.length]}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover opacity-80 transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/25 to-transparent" />
                <div className="absolute left-3.5 top-3.5 flex items-center gap-1.5 text-[11px] font-medium text-white/85">
                  <Tv className="h-3.5 w-3.5" />
                  <span>Live</span>
                </div>
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <div className="truncate font-display text-base font-semibold text-white">
                    {ch.name}
                  </div>
                  <div className="truncate text-xs text-white/70">
                    {ch.network} · {ch.language}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Free Movies Strip */}
      {!searchQuery.trim() && !isEditing && preferences.showFreeMoviesRow && (
        <section className="mt-12 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold tracking-tight text-white/95">
              Free Full Movies
            </h2>
            <button
              type="button"
              onClick={onOpenFreeMovies}
              className="tv-focus-ring inline-flex items-center gap-1 text-xs font-medium text-white/65 transition-colors hover:text-white"
            >
              <span>See all</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2 pt-1">
            {FREE_MOVIE_SOURCES.slice(0, 6).map((item, idx) => (
              <a
                key={item.id}
                href={item.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={radiusStyle}
                className={`tv-focus-ring ${tileMotion} group relative aspect-[16/9] w-[260px] shrink-0 overflow-hidden bg-[#101218] text-left`}
              >
                <img
                  src={MOVIE_ART[idx % MOVIE_ART.length]}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover opacity-80 transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/25 to-transparent" />
                <div className="absolute left-3.5 top-3.5 flex items-center gap-1.5 text-[11px] font-medium text-white/85">
                  <Film className="h-3.5 w-3.5" />
                  <span>Free</span>
                </div>
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <div className="truncate font-display text-base font-semibold text-white">
                    {item.title}
                  </div>
                  <div className="truncate text-xs text-white/70">
                    {item.language}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Custom Category Rows (Projectivy-style) */}
      {!searchQuery.trim() &&
        !isEditing &&
        sortedVisibleCategories.map((cat) => {
          let rowApps = visibleApps.filter((a) => a.categoryId === cat.id);
          if (cat.sortMode === 'alpha') {
            rowApps = [...rowApps].sort((a, b) => a.name.localeCompare(b.name));
          }
          if (rowApps.length === 0) return null;

          return (
            <section key={cat.id} className="mt-12 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold tracking-tight text-white/95">
                  {cat.name}
                </h2>
                <button
                  type="button"
                  onClick={() => onUpdatePreferences({selectedCategoryId: cat.id})}
                  className="tv-focus-ring text-xs text-white/55 hover:text-white"
                >
                  {rowApps.length} apps
                </button>
              </div>
              <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2 pt-1">
                {rowApps.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onFocus={() => onFocusApp(app.id)}
                    onMouseEnter={() => onFocusApp(app.id)}
                    onClick={() => onLaunchApp(app)}
                    style={radiusStyle}
                    className={`tv-focus-ring ${tileMotion} group relative aspect-[16/9] w-[248px] shrink-0 overflow-hidden bg-[#101218] text-left`}
                  >
                    <img
                      src={ARTWORK_BY_ICON[app.icon] ?? INDIA_ART[0]}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover opacity-80 transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/25 to-transparent" />
                    <div className="absolute left-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-lg bg-black/45 backdrop-blur-md">
                      <AppEmblem
                        icon={app.icon}
                        color={iconColor(app.accentLine)}
                        size={16}
                      />
                    </div>
                    {app.isLocked && (
                      <Lock className="absolute right-3.5 top-4 h-3.5 w-3.5 text-amber-200" />
                    )}
                    <div className="absolute inset-x-0 bottom-0 p-3.5">
                      <div className="truncate font-display text-sm font-semibold text-white">
                        {app.name}
                      </div>
                      {preferences.showAppLabels && (
                        <div className="truncate text-[11px] text-white/70">
                          {app.subtitle}
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          );
        })}

      {/* HDMI / TV Inputs Row */}
      {!searchQuery.trim() &&
        !isEditing &&
        preferences.showInputsRow &&
        visibleInputs.length > 0 && (
          <section className="mt-12 space-y-4">
            <h2 className="font-display text-base font-semibold tracking-tight text-white/95">
              Inputs
            </h2>
            <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2 pt-1">
              {visibleInputs.map((inp) => (
                <button
                  key={inp.id}
                  type="button"
                  onClick={() => onSelectInput(inp)}
                  style={radiusStyle}
                  className={`tv-focus-ring ${tileMotion} flex h-[96px] w-[220px] shrink-0 items-center gap-3.5 bg-white/[0.07] px-5 text-left backdrop-blur-xl transition-colors hover:bg-white/[0.13]`}
                >
                  <Cable className="h-5 w-5 shrink-0 text-white/80" />
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-semibold text-white">
                      {inp.label}
                    </div>
                    <div className="truncate text-[11px] text-white/60">
                      {inp.port}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
    </div>
  );
}
