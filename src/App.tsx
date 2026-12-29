import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  Ticket,
} from 'lucide-react';
import { BoardingPassView } from './components/BoardingPassView';
import { DeckPlanStrip } from './components/DeckPlanStrip';
import { PassengerFormModal } from './components/PassengerFormModal';
import { SavedTicketsDrawer } from './components/SavedTicketsDrawer';
import { Scene3D } from './components/Scene3D';
import { ShipNavigationHUD, TOUR_STOPS } from './components/ShipNavigationHUD';
import { WaterlineLoader } from './components/WaterlineLoader';
import {
  ALL_SEATS,
  DECK_CLASSES,
  DECK_CLASS_MAP,
  ROUTE_INFO,
  SAILINGS,
  getFreeSeats,
  suggestSeats,
} from './data/ferryData';
import type {
  DeckClassId,
  ExploreMode,
  IssuedTicket,
  PassengerEntry,
  SailTimeId,
  ViewStage,
} from './types/ferry';

const TIMELINE_STEPS: Array<{ id: ViewStage; label: string }> = [
  { id: 'sea', label: 'Crossing' },
  { id: 'decks', label: 'Deck' },
  { id: 'open', label: 'Seat' },
  { id: 'form', label: 'Passengers' },
  { id: 'ticket', label: 'Boarding pass' },
];

function SailingIcon({ id }: { id: SailTimeId }) {
  if (id === 'morning') return <Sunrise size={15} />;
  if (id === 'midday') return <Sun size={15} />;
  if (id === 'sunset') return <Sunset size={15} />;
  return <Moon size={15} />;
}

export function App() {
  const [sceneReady, setSceneReady] = useState(false);
  const [loaderDone, setLoaderDone] = useState(false);

  const [viewStage, setViewStage] = useState<ViewStage>('sea');
  const [sailingId, setSailingId] = useState<SailTimeId>('morning');
  const [deckClass, setDeckClass] = useState<DeckClassId>('SUN');
  const [passengerCount, setPassengerCount] = useState(1);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [focusedSeatId, setFocusedSeatId] = useState<string | null>(null);

  const [passengers, setPassengers] = useState<PassengerEntry[]>([]);
  const [mobile, setMobile] = useState('');

  const [bookedBySailing, setBookedBySailing] = useState<Record<SailTimeId, string[]>>({
    morning: [],
    midday: [],
    sunset: [],
    night: [],
  });
  const [issuedTickets, setIssuedTickets] = useState<IssuedTicket[]>([]);
  const [activeTicket, setActiveTicket] = useState<IssuedTicket | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [exploreMode, setExploreMode] = useState<ExploreMode>('off');
  const [tourIndex, setTourIndex] = useState(0);
  const [tourPlaying, setTourPlaying] = useState(false);

  useEffect(() => {
    if (exploreMode !== 'tour' || !tourPlaying) return;
    const id = window.setInterval(() => {
      setTourIndex((prev) => (prev + 1) % TOUR_STOPS.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [exploreMode, tourPlaying]);

  const handleChangeExploreMode = useCallback((nextMode: ExploreMode) => {
    setExploreMode(nextMode);
    if (nextMode !== 'tour') setTourPlaying(false);
  }, []);

  const handleSceneReady = useCallback(() => setSceneReady(true), []);
  const handleLoaderFinished = useCallback(() => setLoaderDone(true), []);

  const currentSailing = useMemo(
    () => SAILINGS.find((s) => s.id === sailingId) ?? SAILINGS[0],
    [sailingId]
  );

  const extraTakenSeatIds = bookedBySailing[sailingId] ?? [];

  const takenSet = useMemo(
    () => new Set([...currentSailing.takenSeatIds, ...extraTakenSeatIds]),
    [currentSailing.takenSeatIds, extraTakenSeatIds]
  );

  const computeFreeSeats = useCallback(
    (cls: DeckClassId) => {
      return getFreeSeats(cls, sailingId).filter((s) => !takenSet.has(s.id));
    },
    [sailingId, takenSet]
  );

  // Sync passenger form rows whenever selectedSeatIds changes
  useEffect(() => {
    setPassengers((prev) =>
      selectedSeatIds.map((seatId, idx) => {
        const existingBySeat = prev.find((p) => p.seatId === seatId) ?? prev[idx];
        return {
          seatId,
          name: existingBySeat?.name ?? '',
          age: existingBySeat?.age ?? '',
          preference: existingBySeat?.preference ?? 'standard',
        };
      })
    );
  }, [selectedSeatIds]);

  const handleSelectSailing = (nextId: SailTimeId) => {
    setSailingId(nextId);
    // Release selected seats if switching sailing
    setSelectedSeatIds([]);
    setFocusedSeatId(null);
  };

  const openDeckCutaway = (targetClass: DeckClassId) => {
    setDeckClass(targetClass);
    setViewStage('open');

    // Auto-suggest seats if current selection belongs to another class or is empty
    const currentAreSameClass =
      selectedSeatIds.length > 0 &&
      selectedSeatIds.every((id) => ALL_SEATS.find((s) => s.id === id)?.deckClass === targetClass);

    if (!currentAreSameClass) {
      const freeIds = suggestSeats(targetClass, sailingId, passengerCount).filter(
        (id) => !takenSet.has(id)
      );
      setSelectedSeatIds(freeIds);
      setFocusedSeatId(freeIds[0] ?? null);
    }
  };

  const handleChangePassengerCount = (nextCount: number) => {
    setPassengerCount(nextCount);
    const free = computeFreeSeats(deckClass);
    const freeIds = free.map((s) => s.id);

    setSelectedSeatIds((prev) => {
      const validPrev = prev.filter((id) => freeIds.includes(id));
      if (validPrev.length > nextCount) {
        return validPrev.slice(0, nextCount);
      }
      if (validPrev.length < nextCount) {
        const extras = freeIds.filter((id) => !validPrev.includes(id)).slice(0, nextCount - validPrev.length);
        return [...validPrev, ...extras];
      }
      return validPrev;
    });
  };

  const handleToggleSeat = (seatId: string) => {
    if (takenSet.has(seatId)) return;

    if (viewStage === 'inside') {
      // From inside view: switch focus & replace or add seat seamlessly
      setSelectedSeatIds((prev) => {
        if (prev.includes(seatId)) return prev;
        if (prev.length < passengerCount) return [...prev, seatId];
        return [...prev.slice(0, -1), seatId];
      });
      setFocusedSeatId(seatId);
      return;
    }

    setSelectedSeatIds((prev) => {
      if (prev.includes(seatId)) {
        return prev.filter((id) => id !== seatId);
      }
      let next: string[];
      if (prev.length >= passengerCount) {
        next = [...prev.slice(1), seatId];
      } else {
        next = [...prev, seatId];
      }
      return next;
    });
    setFocusedSeatId(seatId);
  };

  const handleGoInside = (seatId: string) => {
    setSelectedSeatIds((prev) => (prev.includes(seatId) ? prev : [seatId, ...prev.slice(0, passengerCount - 1)]));
    setFocusedSeatId(seatId);
    setViewStage('inside');
  };

  const stepFreeMainSeats = useMemo(() => computeFreeSeats('MAIN'), [computeFreeSeats]);

  const handleSwapToStepFreeMain = (upperSeatId: string) => {
    const replacement = stepFreeMainSeats.find((s) => s.isWindowOrRail) ?? stepFreeMainSeats[0];
    if (!replacement) return;

    // Move entire party cleanly to Main Saloon step-free seats if single or swap seat
    setDeckClass('MAIN');
    const replacementList = [
      replacement.id,
      ...stepFreeMainSeats
        .filter((s) => s.id !== replacement.id)
        .slice(0, Math.max(0, selectedSeatIds.length - 1))
        .map((s) => s.id),
    ];

    setPassengers((prev) =>
      prev.map((p, i) => ({
        ...p,
        seatId: p.seatId === upperSeatId ? replacement.id : replacementList[i] ?? replacement.id,
        preference: 'step-free',
      }))
    );
    setSelectedSeatIds(replacementList);
    setFocusedSeatId(replacement.id);
  };

  const handleIssueTicket = () => {
    const clsMeta = DECK_CLASS_MAP[deckClass];
    const total =
      (clsMeta.fare + ROUTE_INFO.harborFeePerPax + ROUTE_INFO.marineLevyPerPax) *
      selectedSeatIds.length;

    const pnrNum = `${Math.floor(100 + Math.random() * 899)}-${Math.floor(1000 + Math.random() * 8999)}`;
    const ticket: IssuedTicket = {
      pnr: `HLC-${pnrNum}`,
      issuedAt: new Date().toISOString(),
      sailingId,
      deckClass,
      seatIds: [...selectedSeatIds],
      passengers: [...passengers],
      mobile,
      totalFare: total,
      dateLabel: ROUTE_INFO.defaultDate,
    };

    setBookedBySailing((prev) => ({
      ...prev,
      [sailingId]: [...(prev[sailingId] ?? []), ...selectedSeatIds],
    }));
    setIssuedTickets((prev) => [ticket, ...prev]);
    setActiveTicket(ticket);
    setViewStage('ticket');
  };

  const handleBookAnother = () => {
    setSelectedSeatIds([]);
    setFocusedSeatId(null);
    setActiveTicket(null);
    setViewStage('decks');
  };

  const activeStageIndex = useMemo(() => {
    if (viewStage === 'inside') return 2;
    return TIMELINE_STEPS.findIndex((t) => t.id === viewStage);
  }, [viewStage]);

  const focusedSeat = ALL_SEATS.find((s) => s.id === focusedSeatId) ?? null;

  return (
    <div className={`app-root ${currentSailing.theme.isDark ? 'theme-dark' : 'theme-light'}`}>
      {/* 3D WebGL Diorama World */}
      <Scene3D
        viewStage={viewStage}
        sailingId={sailingId}
        deckClass={deckClass}
        selectedSeatIds={selectedSeatIds}
        focusedSeatId={focusedSeatId}
        extraTakenSeatIds={extraTakenSeatIds}
        exploreMode={exploreMode}
        tourIndex={tourIndex}
        onSelectClass={(id) => {
          setDeckClass(id);
          if (viewStage === 'open') {
            openDeckCutaway(id);
          }
        }}
        onToggleSeat={handleToggleSeat}
        onReady={handleSceneReady}
      />

      {/* Waterline Curtain Preloader */}
      {!loaderDone && (
        <WaterlineLoader sceneReady={sceneReady} onFinished={handleLoaderFinished} />
      )}

      {/* Top Navigation & Deck Switcher */}
      <header className="top-bar">
        <button
          type="button"
          className="brand-btn"
          onClick={() => {
            handleChangeExploreMode('off');
            setViewStage('sea');
          }}
        >
          {ROUTE_INFO.brand}
        </button>

        {exploreMode === 'off' && (viewStage === 'open' || viewStage === 'inside') && (
          <nav className="deck-switcher-bar" aria-label="Decks">
            {DECK_CLASSES.map((dc) => {
              const freeCount = computeFreeSeats(dc.id).length;
              const isActive = dc.id === deckClass;
              return (
                <button
                  key={dc.id}
                  type="button"
                  onClick={() => {
                    if (viewStage === 'inside') {
                      openDeckCutaway(dc.id);
                    } else {
                      openDeckCutaway(dc.id);
                    }
                  }}
                  className={`deck-tab-pill ${isActive ? 'active' : ''}`}
                >
                  <strong>{dc.shortName}</strong>
                  <span>{freeCount}</span>
                </button>
              );
            })}
          </nav>
        )}

        <div className="top-bar-actions">
          <button
            type="button"
            className={`tickets-btn ${exploreMode !== 'off' ? 'active' : ''}`}
            onClick={() => handleChangeExploreMode(exploreMode === 'off' ? 'tour' : 'off')}
          >
            <Compass size={15} />
            <span>{exploreMode === 'off' ? 'Ship Tour' : 'Exit Tour'}</span>
          </button>

          <button
            type="button"
            className="tickets-btn"
            onClick={() => setDrawerOpen(true)}
          >
            <Ticket size={15} />
            <span>Tickets{issuedTickets.length > 0 ? ` (${issuedTickets.length})` : ''}</span>
          </button>
        </div>
      </header>

      {/* ==================== STAGE 1: SEA / HERO ==================== */}
      {exploreMode === 'off' && viewStage === 'sea' && (
        <main className="hero-overlay">
          <div className="hero-copy">
            <span className="hero-eyebrow">
              {ROUTE_INFO.vessel} · {ROUTE_INFO.origin} → {ROUTE_INFO.destination}
            </span>
            <h1 className="hero-title">
              Cross the
              <br />
              sound by sea
            </h1>
            <p className="hero-desc">
              {ROUTE_INFO.crossingSummary} Choose a deck, open the catamaran, and preview your
              exact view before booking.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn-accent"
                onClick={() => setViewStage('decks')}
              >
                Book a seat
              </button>
              <button
                type="button"
                className="text-link-btn on-dark"
                onClick={() => openDeckCutaway(deckClass)}
              >
                <Compass size={15} />
                <span>Open {DECK_CLASS_MAP[deckClass].name}</span>
              </button>
            </div>
          </div>

          <aside className="sailings-panel" aria-label="Daily crossings">
            <div className="sailings-header">
              <span>Leaves {ROUTE_INFO.origin}</span>
              <strong>{currentSailing.name}</strong>
              <small>{currentSailing.weatherNote}</small>
            </div>
            <div className="sailings-list">
              {SAILINGS.map((s) => {
                const active = s.id === sailingId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectSailing(s.id)}
                    className={`sailing-row ${active ? 'active' : ''}`}
                  >
                    <span className="sailing-name">
                      <SailingIcon id={s.id} />
                      <span>{s.name}</span>
                    </span>
                    <span className="sailing-time">{s.departTime}</span>
                  </button>
                );
              })}
            </div>
          </aside>
        </main>
      )}

      {/* ==================== STAGE 2: CHOOSE A DECK ==================== */}
      {exploreMode === 'off' && viewStage === 'decks' && (
        <section className="decks-overlay">
          <div className="decks-header-card">
            <h2 className="decks-title">Choose a deck</h2>
            <p className="decks-sub">
              {currentSailing.code} {currentSailing.name} ({currentSailing.departTime}) · Drag to
              inspect the catamaran
            </p>
          </div>

          <div className="decks-strip-wrap">
            <div className="class-cards-row">
              {DECK_CLASSES.map((dc) => {
                const freeCount = computeFreeSeats(dc.id).length;
                const active = dc.id === deckClass;
                return (
                  <button
                    key={dc.id}
                    type="button"
                    onClick={() => setDeckClass(dc.id)}
                    className={`class-card ${active ? 'active' : ''}`}
                  >
                    <div className="class-card-code">{dc.shortName}</div>
                    <div className="class-card-fare">${dc.fare}</div>
                    <div className="class-card-left">
                      {freeCount > 0 ? `${freeCount} free` : 'Waitlist'}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="decks-cta-row">
              <button
                type="button"
                className="btn-accent"
                onClick={() => openDeckCutaway(deckClass)}
              >
                Open {DECK_CLASS_MAP[deckClass].name}
              </button>
              <button
                type="button"
                className="text-link-btn on-dark"
                onClick={() => setViewStage('sea')}
              >
                Change crossing
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ==================== STAGE 3: OPEN CUTAWAY & SEAT PLAN ==================== */}
      {exploreMode === 'off' && viewStage === 'open' && (
        <section className="open-overlay">
          <DeckPlanStrip
            deckClass={deckClass}
            takenSet={takenSet}
            selectedSeatIds={selectedSeatIds}
            passengerCount={passengerCount}
            onChangePassengerCount={handleChangePassengerCount}
            onToggleSeat={handleToggleSeat}
            onGoInside={handleGoInside}
            onContinue={() => setViewStage('form')}
          />
        </section>
      )}

      {/* ==================== STAGE 4: FIRST-PERSON INTERIOR VIEW ==================== */}
      {exploreMode === 'off' && viewStage === 'inside' && (
        <section className="inside-overlay">
          <div className="inside-hud-pill">
            <div className="inside-hud-info">
              <span className="inside-badge">{focusedSeat?.code ?? deckClass}</span>
              <div>
                <strong>{focusedSeat?.label ?? DECK_CLASS_MAP[deckClass].name}</strong>
                <small>Drag to look around · Tap nearby badges to switch</small>
              </div>
            </div>
            <div className="inside-hud-actions">
              <button
                type="button"
                className="btn-secondary-inline"
                onClick={() => setViewStage('open')}
              >
                <ArrowLeft size={14} />
                <span>Back up</span>
              </button>
              <button
                type="button"
                className="btn-accent"
                onClick={() => setViewStage('form')}
                disabled={selectedSeatIds.length === 0}
              >
                Continue
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ==================== STAGE 5: PASSENGER FORM ==================== */}
      {exploreMode === 'off' && viewStage === 'form' && (
        <section className="form-overlay">
          <PassengerFormModal
            sailingId={sailingId}
            deckClass={deckClass}
            selectedSeatIds={selectedSeatIds}
            passengers={passengers}
            mobile={mobile}
            hasStepFreeMainSeat={stepFreeMainSeats.length > 0}
            onChangePassengers={setPassengers}
            onChangeMobile={setMobile}
            onSwapToStepFreeMain={handleSwapToStepFreeMain}
            onBack={() => setViewStage('open')}
            onSubmit={handleIssueTicket}
          />
        </section>
      )}

      {/* ==================== STAGE 6: PAPER BOARDING PASS ==================== */}
      {exploreMode === 'off' && viewStage === 'ticket' && activeTicket && (
        <section className="ticket-overlay">
          <BoardingPassView ticket={activeTicket} onBookAnother={handleBookAnother} />
        </section>
      )}

      {/* Guided Ship Tour HUD */}
      <ShipNavigationHUD
        exploreMode={exploreMode}
        tourIndex={tourIndex}
        tourPlaying={tourPlaying}
        onChangeMode={handleChangeExploreMode}
        onSelectTourIndex={(idx) => {
          setTourPlaying(false);
          setTourIndex(idx);
        }}
        onToggleTourPlay={() => setTourPlaying((p) => !p)}
      />

      {/* Bottom 5-Step Progress Timeline */}
      {exploreMode === 'off' && (
        <footer className="timeline-footer" aria-label="Booking progress">
        <div className="timeline-track">
          {TIMELINE_STEPS.map((step, idx) => {
            const isCurrent = idx === activeStageIndex;
            const isPast = idx < activeStageIndex && viewStage !== 'ticket';
            const canClick =
              (idx === 0 && viewStage !== 'sea') ||
              (idx === 1 && activeStageIndex >= 1 && viewStage !== 'ticket') ||
              (idx === 2 && activeStageIndex >= 2 && viewStage !== 'ticket') ||
              (idx === 3 && activeStageIndex >= 3 && viewStage !== 'ticket');

            return (
              <button
                key={step.id}
                type="button"
                disabled={!canClick}
                onClick={() => {
                  if (!canClick) return;
                  if (step.id === 'open') {
                    openDeckCutaway(deckClass);
                  } else {
                    setViewStage(step.id);
                  }
                }}
                className={`timeline-step ${isCurrent ? 'current' : ''} ${isPast ? 'past' : ''}`}
              >
                <span className="timeline-tick" />
                <span className="timeline-label">{step.label}</span>
              </button>
            );
          })}
        </div>
        </footer>
      )}

      {/* Saved Tickets Drawer */}
      <SavedTicketsDrawer
        open={drawerOpen}
        tickets={issuedTickets}
        onClose={() => setDrawerOpen(false)}
        onSelectTicket={(ticket) => {
          setSailingId(ticket.sailingId);
          setDeckClass(ticket.deckClass);
          setActiveTicket(ticket);
          setViewStage('ticket');
        }}
      />
    </div>
  );
}

export default App;
