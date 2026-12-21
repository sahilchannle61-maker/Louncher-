import {useMemo, useState} from 'react';
import {ExternalLink, Film} from 'lucide-react';
import {FREE_MOVIE_SOURCES, FreeMovieSource} from '../data/indiaContent';

const MOVIE_ART = [
  '/src/assets/images/tv_poster_cinema_1797793583303.jpg',
  '/src/assets/images/tv_poster_horizon_1797793584578.jpg',
  '/src/assets/images/tv_poster_music_1797793584235.jpg',
  '/src/assets/images/wallpaper_misty_cedar_1797791064533.jpg',
  '/src/assets/images/wallpaper_alpine_dusk_1797791062667.jpg',
  '/src/assets/images/wallpaper_nordic_fjord_1797791064124.jpg',
];

interface FreeMoviesViewProps {
  searchQuery: string;
  onOpenMovieSource: (source: FreeMovieSource) => boolean;
}

const CATEGORIES = [
  'All',
  'Hindi',
  'South Dubbed',
  'Classics',
  'OTT Apps',
  'Global Free',
] as const;

export function FreeMoviesView({searchQuery, onOpenMovieSource}: FreeMoviesViewProps) {
  const [activeCategory, setActiveCategory] = useState<(typeof CATEGORIES)[number]>('All');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FREE_MOVIE_SOURCES.filter((item) => {
      const catMatch = activeCategory === 'All' || item.category === activeCategory;
      const qMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.provider.toLowerCase().includes(q) ||
        item.language.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [activeCategory, searchQuery]);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 pb-24 pt-28 md:px-14 animate-fade-lift">
      <div className="flex flex-col gap-5 pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-white/60">
            Full-length official hubs
            <span className="mx-2 text-white/25">·</span>
            Free &amp; ad-supported
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-white">
            Free Movies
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
          No free movie hubs match your search.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item, idx) => (
            <a
              key={item.id}
              href={item.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (onOpenMovieSource(item)) {
                  e.preventDefault();
                }
              }}
              className="tv-focus-ring tv-tile group relative aspect-[16/10] overflow-hidden rounded-2xl bg-[#101218] text-left"
            >
              <img
                src={MOVIE_ART[idx % MOVIE_ART.length]}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover opacity-80 transition-transform duration-700 tv-ease group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/32 to-black/10" />

              <div className="absolute inset-x-4 top-4 flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/50 backdrop-blur-md">
                  <Film className="h-4 w-4 text-white" />
                </span>
                <span className="text-[11px] font-medium text-white/85">Free</span>
              </div>

              <div className="absolute inset-x-4 bottom-4">
                <div className="font-display text-lg font-semibold leading-tight text-white">
                  {item.title}
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-xs text-white/75">
                  <span className="truncate">{item.language}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-white/75" />
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
