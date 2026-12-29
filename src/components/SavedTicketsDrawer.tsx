import { X, Ticket } from 'lucide-react';
import { ALL_SEATS, DECK_CLASS_MAP, SAILINGS } from '../data/ferryData';
import type { IssuedTicket } from '../types/ferry';

interface SavedTicketsDrawerProps {
  open: boolean;
  tickets: IssuedTicket[];
  onClose: () => void;
  onSelectTicket: (ticket: IssuedTicket) => void;
}

export function SavedTicketsDrawer({
  open,
  tickets,
  onClose,
  onSelectTicket,
}: SavedTicketsDrawerProps) {
  if (!open) return null;

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="tickets-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div className="drawer-title-wrap">
            <Ticket size={18} />
            <h3>Your sample passes</h3>
          </div>
          <button type="button" onClick={onClose} className="icon-close-btn" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {tickets.length === 0 ? (
          <p className="drawer-empty">
            No boarding passes issued yet. Choose a crossing, pick your deck spot, and issue a
            sample pass to see it here.
          </p>
        ) : (
          <div className="drawer-list">
            {tickets.map((t) => {
              const sailing = SAILINGS.find((s) => s.id === t.sailingId) ?? SAILINGS[0];
              const cls = DECK_CLASS_MAP[t.deckClass];
              const seats = t.seatIds
                .map((id) => ALL_SEATS.find((s) => s.id === id)?.code ?? id)
                .join(', ');
              return (
                <button
                  key={t.pnr}
                  type="button"
                  className="drawer-ticket-card"
                  onClick={() => {
                    onSelectTicket(t);
                    onClose();
                  }}
                >
                  <div className="drawer-card-top">
                    <strong>PNR {t.pnr}</strong>
                    <span>{sailing.departTime}</span>
                  </div>
                  <div className="drawer-card-mid">
                    {sailing.name} · {cls.name} ({seats})
                  </div>
                  <div className="drawer-card-bot">
                    <span>{t.passengers[0]?.name}</span>
                    <span>${t.totalFare}.00</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </aside>
    </div>
  );
}
