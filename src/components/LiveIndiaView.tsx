import {useMemo, useState} from 'react';
import {ExternalLink, Radio, Tv} from 'lucide-react';
import {INDIA_LIVE_CHANNELS, IndiaLiveChannel} from '../data/indiaContent';

const CHANNEL_ART = [
  '/src/assets/images/wallpaper_alpine_dusk_1797791062667.jpg',
  '/src/assets/images/tv_poster_sports_1797793583684.jpg',
  '/src/assets/images/wallpaper_nordic_fjord_1797791064124.jpg',
  '/src/assets/images/wallpaper_basalt_coast_1797791066408.jpg',
  '/src/assets/images/wallpaper_midnight_dunes_1797791064289.jpg',
  '/src/assets/images/wallpaper_misty_cedar_1797791064533.jpg',
];

interface LiveIndiaViewProps {
  searchQuery: string;
  onWatchChannel: (channel: IndiaLiveChannel) => boolean;
}

const CATEGORIES = [
  'All',
  'Prasar Bharati',
  'Hindi News',
  'Sports',
  'Global News',
  'Culture',
] as const;

export function LiveIndiaView({searchQuery, onWatchChannel}: LiveIndiaViewProps) {
  const [activeCategory, setActiveCategory] = useState<(typeof CATEGORIES)[number]>('All');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return INDIA_LIVE_CHANNELS.filter((ch) => {
      const catMatch = activeCategory === 'All' || ch.category === activeCategory;
      const qMatch =
        !q ||
        ch.name.toLowerCase().includes(q) ||
        ch.network.toLowerCase().includes(q) ||
        ch.language.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [activeCategory, searchQuery]);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 pb-24 pt-28 md:px-14 animate-fade-lift">
      <div className="flex flex-col gap-5 pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-white/60">
            Official free-to-air broadcasts
            <span className="mx-2 text-white/25">·</span>
            Legal public streams
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-white">
            India Live TV
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-full bg-white/[0.08] p-1 backdrop-blur-xl w-fit">
          {CATEGORIES.map((cat) => {
            const active = cat === activeCategory;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`tv-focus-ring rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#050608]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-12 text-sm text-white/60">
          No live channels match your search.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((ch, idx) => (
            <a
              key={ch.id}
              href={ch.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (onWatchChannel(ch)) {
                  e.preventDefault();
                }
              }}
              className="tv-focus-ring tv-tile group relative aspect-[16/9] overflow-hidden rounded-2xl bg-[#101218] text-left"
            >
              <img
                src={CHANNEL_ART[idx % CHANNEL_ART.length]}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover opacity-80 transition-transform duration-700 tv-ease group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/10" />

              <div className="absolute inset-x-4 top-4 flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/50 backdrop-blur-md">
                  <Tv className="h-4 w-4 text-white" />
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/90">
                  <Radio className="h-3 w-3" />
                  <span>Live</span>
                </span>
              </div>

              <div className="absolute inset-x-4 bottom-4">
                <div className="flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-display text-lg font-semibold text-white">
                      {ch.name}
                    </div>
                    <div className="truncate text-xs text-white/75">
                      {ch.network} · {ch.language}
                    </div>
                  </div>
                  <ExternalLink className="mb-1 h-3.5 w-3.5 shrink-0 text-white/75" />
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
