import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Pause,
  Play,
  X,
} from 'lucide-react';
import type { ExploreMode } from '../types/ferry';

export interface TourStop {
  id: string;
  title: string;
  subtitle: string;
  camOffset: [number, number, number];
  targetOffset: [number, number, number];
  cutawayClass?: 'CABIN' | 'MAIN';
}

export const TOUR_STOPS: TourStop[] = [
  {
    id: 'bow',
    title: 'Bow & Bridge Helm',
    subtitle: 'Streamlined raked wheelhouse, windlass & foredeck glass conservatory',
    camOffset: [16.0, 5.0, 12.2],
    targetOffset: [4.2, 2.5, 0],
  },
  {
    id: 'sun',
    title: 'Sun Deck & Spa Pool',
    subtitle: 'Carrara marble mosaic plunge pool, glass balustrades & loungers',
    camOffset: [-6.4, 7.6, 8.8],
    targetOffset: [-4.4, 3.3, 0],
  },
  {
    id: 'cabins',
    title: 'VIP Sea Cabins',
    subtitle: 'Private balconies, marble en-suite baths & velvet lounge sofas',
    camOffset: [3.6, 8.8, 7.8],
    targetOffset: [3.8, 3.4, 0],
    cutawayClass: 'CABIN',
  },
  {
    id: 'main',
    title: 'Main Dining & Bar',
    subtitle: 'Illuminated marble cocktail bar & sea-view fine dining saloon',
    camOffset: [1.0, 8.4, 8.4],
    targetOffset: [0.8, 1.5, 0],
    cutawayClass: 'MAIN',
  },
  {
    id: 'cafe',
    title: 'Aft Bistro & Wake',
    subtitle: 'Espresso galley, pastry vitrine & bistro tables overlooking the wake',
    camOffset: [-12.2, 5.2, 8.2],
    targetOffset: [-5.8, 1.6, 0],
  },
  {
    id: 'horizon',
    title: 'Beacon Point & Marina',
    subtitle: 'Isle of Maris harbor town, marina yachts & octagonal lighthouse',
    camOffset: [-16.5, 7.4, 21.5],
    targetOffset: [1.2, 2.6, -16.0],
  },
];

interface ShipNavigationHUDProps {
  exploreMode: ExploreMode;
  tourIndex: number;
  tourPlaying: boolean;
  onChangeMode: (mode: ExploreMode) => void;
  onSelectTourIndex: (idx: number) => void;
  onToggleTourPlay: () => void;
}

export function ShipNavigationHUD({
  exploreMode,
  tourIndex,
  tourPlaying,
  onChangeMode,
  onSelectTourIndex,
  onToggleTourPlay,
}: ShipNavigationHUDProps) {
  if (exploreMode !== 'tour') return null;

  const activeStop = TOUR_STOPS[tourIndex] ?? TOUR_STOPS[0];

  return (
    <div className="explore-hud-root">
      {/* Top Mode Bar */}
      <div className="explore-mode-bar">
        <span className="explore-tab active">
          <Compass size={15} />
          <span>Guided Ship Tour</span>
        </span>
        <button
          type="button"
          className="explore-close-btn"
          onClick={() => onChangeMode('off')}
          aria-label="Exit guided tour"
        >
          <X size={15} />
          <span>Back to Booking</span>
        </button>
      </div>

      {/* Guided Ship Tour Dock */}
      <div className="tour-dock">
        <div className="tour-stop-header">
          <div>
            <span className="tour-badge">
              STOP {tourIndex + 1} / {TOUR_STOPS.length}
            </span>
            <h3>{activeStop.title}</h3>
            <p>{activeStop.subtitle}</p>
          </div>
          <div className="tour-transport">
            <button
              type="button"
              className="tour-icon-btn"
              onClick={() =>
                onSelectTourIndex((tourIndex - 1 + TOUR_STOPS.length) % TOUR_STOPS.length)
              }
              aria-label="Previous stop"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="btn-accent tour-play-btn"
              onClick={onToggleTourPlay}
            >
              {tourPlaying ? <Pause size={15} /> : <Play size={15} />}
              <span>{tourPlaying ? 'Pause' : 'Auto Tour'}</span>
            </button>
            <button
              type="button"
              className="tour-icon-btn"
              onClick={() => onSelectTourIndex((tourIndex + 1) % TOUR_STOPS.length)}
              aria-label="Next stop"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="tour-pills-row">
          {TOUR_STOPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectTourIndex(idx)}
              className={`tour-stop-pill ${idx === tourIndex ? 'active' : ''}`}
            >
              {s.title}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
