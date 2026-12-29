import { Eye, Minus, Plus } from 'lucide-react';
import { DECK_CLASS_MAP, getSeatsByClass } from '../data/ferryData';
import type { DeckClassId, SeatItem } from '../types/ferry';

interface DeckPlanStripProps {
  deckClass: DeckClassId;
  takenSet: Set<string>;
  selectedSeatIds: string[];
  passengerCount: number;
  onChangePassengerCount: (next: number) => void;
  onToggleSeat: (seatId: string) => void;
  onGoInside: (seatId: string) => void;
  onContinue: () => void;
}

export function DeckPlanStrip({
  deckClass,
  takenSet,
  selectedSeatIds,
  passengerCount,
  onChangePassengerCount,
  onToggleSeat,
  onGoInside,
  onContinue,
}: DeckPlanStripProps) {
  const classMeta = DECK_CLASS_MAP[deckClass];
  const seats = getSeatsByClass(deckClass);
  const selectedSet = new Set(selectedSeatIds);

  // Group seats by rowGroup preserving declaration order
  const rowGroups: Array<{ groupName: string; items: SeatItem[] }> = [];
  seats.forEach((seat) => {
    const existing = rowGroups.find((g) => g.groupName === seat.rowGroup);
    if (existing) {
      existing.items.push(seat);
    } else {
      rowGroups.push({ groupName: seat.rowGroup, items: [seat] });
    }
  });

  const primarySeat =
    seats.find((s) => selectedSet.has(s.id)) ??
    seats.find((s) => !takenSet.has(s.id)) ??
    seats[0];

  const chosenLabel =
    selectedSeatIds.length > 0
      ? selectedSeatIds
          .map((id) => seats.find((s) => s.id === id)?.code ?? id)
          .join(', ')
      : 'None selected';

  const totalBaseFare = classMeta.fare * Math.max(1, selectedSeatIds.length);

  return (
    <div className="deck-plan-strip">
      <div className="plan-info-col">
        <div className="plan-title-row">
          <span className="plan-class-badge">{classMeta.shortName}</span>
          <div>
            <h2 className="plan-class-name">{classMeta.name}</h2>
            <p className="plan-class-hint">
              {selectedSeatIds.length > 0
                ? 'Picked for you. Tap another in 3D or below.'
                : 'Tap any free spot in 3D or the schematic.'}
            </p>
          </div>
        </div>

        <div className="plan-controls-row">
          <div className="pax-stepper" aria-label="Passenger count">
            <button
              type="button"
              onClick={() => onChangePassengerCount(Math.max(1, passengerCount - 1))}
              disabled={passengerCount <= 1}
              aria-label="Fewer passengers"
            >
              <Minus size={14} />
            </button>
            <span>
              {passengerCount} {passengerCount === 1 ? 'traveler' : 'travelers'}
            </span>
            <button
              type="button"
              onClick={() => onChangePassengerCount(Math.min(6, passengerCount + 1))}
              disabled={passengerCount >= 6}
              aria-label="More passengers"
            >
              <Plus size={14} />
            </button>
          </div>

          <div className="plan-legend">
            <span>
              <i className="legend-dot free" /> Free
            </span>
            <span>
              <i className="legend-dot taken" /> Taken
            </span>
            <span>
              <i className="legend-dot yours" /> Yours
            </span>
          </div>
        </div>
      </div>

      <div className="plan-grid-col">
        {rowGroups.map((group) => (
          <div key={group.groupName} className="plan-row">
            <span className="plan-row-label">{group.groupName}</span>
            <div className="plan-row-seats">
              {group.items.map((seat) => {
                const isTaken = takenSet.has(seat.id);
                const isYours = selectedSet.has(seat.id);
                return (
                  <button
                    key={seat.id}
                    type="button"
                    disabled={isTaken}
                    onClick={() => onToggleSeat(seat.id)}
                    title={isTaken ? `${seat.label} (Taken)` : seat.label}
                    className={`plan-seat-btn ${isTaken ? 'taken' : isYours ? 'yours' : 'free'}`}
                  >
                    {seat.code}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="plan-cta-col">
        <div className="plan-fare-block">
          <div className="plan-fare-amount">${totalBaseFare}</div>
          <div className="plan-fare-seats">
            {selectedSeatIds.length > 0 ? `Seats: ${chosenLabel}` : 'Select a seat'}
          </div>
        </div>
        <div className="plan-btn-pair">
          <button
            type="button"
            className="btn-secondary-inline"
            onClick={() => primarySeat && onGoInside(primarySeat.id)}
            disabled={!primarySeat}
          >
            <Eye size={15} />
            <span>View from {primarySeat?.code ?? 'deck'}</span>
          </button>
          <button
            type="button"
            className="btn-accent"
            onClick={onContinue}
            disabled={selectedSeatIds.length === 0}
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
