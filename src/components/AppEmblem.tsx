import {
  Cast,
  Cloud,
  Clapperboard,
  Disc3,
  Folder,
  Gamepad2,
  Globe,
  Headphones,
  Image as ImageIcon,
  Newspaper,
  PlaySquare,
  Radio,
  Trophy,
  Tv,
} from 'lucide-react';
import {AppIconKey} from '../types';

interface AppEmblemProps {
  icon: AppIconKey;
  color: string;
  size?: number;
}

export function AppEmblem({icon, color, size = 26}: AppEmblemProps) {
  const props = {size, strokeWidth: 1.6, style: {color}};

  switch (icon) {
    case 'cinema':
      return <Clapperboard {...props} />;
    case 'streams':
      return <PlaySquare {...props} />;
    case 'live':
      return <Tv {...props} />;
    case 'music':
      return <Disc3 {...props} />;
    case 'gallery':
      return <ImageIcon {...props} />;
    case 'browser':
      return <Globe {...props} />;
    case 'files':
      return <Folder {...props} />;
    case 'games':
      return <Gamepad2 {...props} />;
    case 'podcast':
      return <Headphones {...props} />;
    case 'sports':
      return <Trophy {...props} />;
    case 'news':
      return <Newspaper {...props} />;
    case 'cast':
      return <Cast {...props} />;
    case 'weather':
      return <Cloud {...props} />;
    case 'player':
      return <Radio {...props} />;
  }
}
