import { useState } from 'react';
import { ArrowLeft, ShieldAlert, Sparkles } from 'lucide-react';
import {
  ALL_SEATS,
  DECK_CLASS_MAP,
  ROUTE_INFO,
  SAILINGS,
} from '../data/ferryData';
import type {
  DeckClassId,
  PassengerEntry,
  SailTimeId,
} from '../types/ferry';

interface PassengerFormModalProps {
  sailingId: SailTimeId;
  deckClass: DeckClassId;
  selectedSeatIds: string[];
  passengers: PassengerEntry[];
  mobile: string;
  hasStepFreeMainSeat: boolean;
  onChangePassengers: (next: PassengerEntry[]) => void;
  onChangeMobile: (val: string) => void;
  onSwapToStepFreeMain: (upperSeatId: string) => void;
  onBack: () => void;
  onSubmit: () => void;
}

export function PassengerFormModal({
  sailingId,
  deckClass,
  selectedSeatIds,
  passengers,
  mobile,
  hasStepFreeMainSeat,
  onChangePassengers,
  onChangeMobile,
  onSwapToStepFreeMain,
  onBack,
  onSubmit,
}: PassengerFormModalProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const sailing = SAILINGS.find((s) => s.id === sailingId) ?? SAILINGS[0];
  const classMeta = DECK_CLASS_MAP[deckClass];

  const baseFare = classMeta.fare * selectedSeatIds.length;
  const harborFees = ROUTE_INFO.harborFeePerPax * selectedSeatIds.length;
  const marineLevies = ROUTE_INFO.marineLevyPerPax * selectedSeatIds.length;
  const total = baseFare + harborFees + marineLevies;

  const updatePassenger = (idx: number, patch: Partial<PassengerEntry>) => {
    const updated = passengers.map((p, i) => (i === idx ? { ...p, ...patch } : p));
    onChangePassengers(updated);
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`name-${idx}`];
      delete next[`age-${idx}`];
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    passengers.forEach((p, idx) => {
      if (!p.name.trim()) {
        nextErrors[`name-${idx}`] = 'Please add passenger name';
      }
      const ageNum = Number(p.age);
      if (!p.age.trim() || Number.isNaN(ageNum) || ageNum < 1 || ageNum > 110) {
        nextErrors[`age-${idx}`] = 'Enter a valid age (1–110)';
      }
    });

    const cleanedMobile = mobile.replace(/\D/g, '');
    if (cleanedMobile.length < 7) {
      nextErrors.mobile = 'Enter a valid phone number (7+ digits)';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSubmit();
  };

  return (
    <div className="passenger-panel">
      <div className="passenger-header">
        <button type="button" className="text-link-btn" onClick={onBack}>
          <ArrowLeft size={15} />
          <span>Back to deck</span>
        </button>
        <span className="manifest-tag">MANIFEST · {sailing.code}</span>
      </div>

      <h2 className="passenger-title">Traveler details</h2>
      <p className="passenger-sub">
        {ROUTE_INFO.origin} → {ROUTE_INFO.destination} · {sailing.departTime} ({sailing.name})
      </p>

      <form onSubmit={handleSubmit} noValidate className="passenger-form">
        <div className="passenger-list">
          {passengers.map((pax, idx) => {
            const seat = ALL_SEATS.find((s) => s.id === pax.seatId);
            const ageNum = Number(pax.age);
            const needsStairNote =
              !Number.isNaN(ageNum) &&
              ageNum >= 60 &&
              seat &&
              !seat.isStepFree &&
              hasStepFreeMainSeat;

            return (
              <div key={pax.seatId} className="passenger-card">
                <div className="passenger-card-top">
                  <span className="seat-pill-tag">{seat?.code ?? pax.seatId}</span>
                  <span className="seat-desc-tag">
                    {seat?.label ?? 'Selected seat'} · {classMeta.name}
                  </span>
                </div>

                <div className="passenger-fields-grid">
                  <label className="field-label">
                    <span>Full name</span>
                    <input
                      type="text"
                      placeholder="e.g. Clara Vance"
                      value={pax.name}
                      onChange={(e) => updatePassenger(idx, { name: e.target.value })}
                      className={errors[`name-${idx}`] ? 'has-error' : ''}
                    />
                    {errors[`name-${idx}`] && (
                      <small className="field-error">{errors[`name-${idx}`]}</small>
                    )}
                  </label>

                  <label className="field-label age-field">
                    <span>Age</span>
                    <input
                      type="number"
                      min={1}
                      max={110}
                      placeholder="34"
                      value={pax.age}
                      onChange={(e) => updatePassenger(idx, { age: e.target.value })}
                      className={errors[`age-${idx}`] ? 'has-error' : ''}
                    />
                    {errors[`age-${idx}`] && (
                      <small className="field-error">{errors[`age-${idx}`]}</small>
                    )}
                  </label>
                </div>

                {needsStairNote && (
                  <div className="step-free-offer">
                    <Sparkles size={14} />
                    <span>
                      Upper deck uses exterior stairs. Switch {seat?.code} to a free step-free Main
                      Saloon window seat?
                    </span>
                    <button
                      type="button"
                      onClick={() => onSwapToStepFreeMain(pax.seatId)}
                    >
                      Switch free
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <label className="field-label">
          <span>Mobile number for boarding pass</span>
          <input
            type="tel"
            placeholder="+1 555 234 8819"
            value={mobile}
            onChange={(e) => {
              onChangeMobile(e.target.value);
              setErrors((prev) => {
                const next = { ...prev };
                delete next.mobile;
                return next;
              });
            }}
            className={errors.mobile ? 'has-error' : ''}
          />
          {errors.mobile && <small className="field-error">{errors.mobile}</small>}
        </label>

        <div className="fare-breakdown">
          <div className="fare-line">
            <span>
              {classMeta.name} × {selectedSeatIds.length}
            </span>
            <span>${baseFare}.00</span>
          </div>
          <div className="fare-line">
            <span>Harbor boarding fee</span>
            <span>${harborFees}.00</span>
          </div>
          <div className="fare-line">
            <span>Marine conservation levy</span>
            <span>${marineLevies}.00</span>
          </div>
          <div className="fare-total">
            <span>Total</span>
            <span>${total}.00</span>
          </div>
        </div>

        <div className="sample-notice">
          <ShieldAlert size={14} />
          <span>Concept showcase — no real ticket is booked and nothing is charged.</span>
        </div>

        <button type="submit" className="btn-accent btn-full">
          Issue boarding pass
        </button>
      </form>
    </div>
  );
}
