import { useState } from 'react';
import { Download, RotateCcw, Scissors } from 'lucide-react';
import {
  ALL_SEATS,
  DECK_CLASS_MAP,
  ROUTE_INFO,
  SAILINGS,
} from '../data/ferryData';
import type { IssuedTicket } from '../types/ferry';

interface BoardingPassViewProps {
  ticket: IssuedTicket;
  onBookAnother: () => void;
}

export function BoardingPassView({ ticket, onBookAnother }: BoardingPassViewProps) {
  const [stubTorn, setStubTorn] = useState(false);
  const [saving, setSaving] = useState(false);

  const sailing = SAILINGS.find((s) => s.id === ticket.sailingId) ?? SAILINGS[0];
  const classMeta = DECK_CLASS_MAP[ticket.deckClass];
  const seatCodes = ticket.seatIds
    .map((id) => ALL_SEATS.find((s) => s.id === id)?.code ?? id)
    .join(', ');

  const leadPassenger = ticket.passengers[0];
  const extraCount = ticket.passengers.length - 1;

  const handleSavePicture = () => {
    setSaving(true);
    try {
      const glCanvas = document.querySelector('canvas');
      const out = document.createElement('canvas');
      out.width = 1440;
      out.height = 760;
      const ctx = out.getContext('2d');
      if (!ctx) return;

      // Backdrop sea tone behind card
      ctx.fillStyle = sailing.theme.seaDeep;
      ctx.fillRect(0, 0, out.width, out.height);
      if (glCanvas) {
        ctx.drawImage(glCanvas, 0, 0, out.width, out.height);
      }

      // Draw paper boarding pass frame
      const cardX = 110;
      const cardY = 85;
      const cardW = 1220;
      const cardH = 590;
      const winX = cardX + 34;
      const winY = cardY + 34;
      const winW = 470;
      const winH = cardH - 68;
      const stubX = cardX + 975;

      // Shadow
      ctx.save();
      ctx.shadowColor = 'rgba(14, 24, 38, 0.35)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = '#F7F1E3';
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 16);
      ctx.fill();
      ctx.restore();

      // Re-draw WebGL view inside window cutout
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(winX, winY, winW, winH, 14);
      ctx.clip();
      if (glCanvas) {
        ctx.drawImage(glCanvas, 0, 0, out.width, out.height);
      } else {
        ctx.fillStyle = sailing.theme.seaShallow;
        ctx.fillRect(winX, winY, winW, winH);
      }
      ctx.strokeStyle = 'rgba(29, 53, 73, 0.25)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();

      // Main details typography
      const tx = cardX + 540;
      ctx.fillStyle = '#1D3549';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillText(ROUTE_INFO.brand, tx, cardY + 76);

      ctx.fillStyle = '#5B6975';
      ctx.font = '500 18px monospace';
      ctx.fillText(`PNR ${ticket.pnr}`, stubX - 210, cardY + 74);

      ctx.strokeStyle = '#1D3549';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, cardY + 96);
      ctx.lineTo(stubX - 32, cardY + 96);
      ctx.stroke();

      ctx.fillStyle = '#1D3549';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(`${sailing.departTime}  ${ROUTE_INFO.origin}`, tx, cardY + 165);
      ctx.fillText(`${sailing.arriveTime}  ${ROUTE_INFO.destination}`, tx, cardY + 218);

      ctx.strokeStyle = 'rgba(29, 53, 73, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tx, cardY + 252);
      ctx.lineTo(stubX - 32, cardY + 252);
      ctx.stroke();

      ctx.fillStyle = '#314454';
      ctx.font = '500 22px sans-serif';
      ctx.fillText(ticket.dateLabel, tx, cardY + 305);
      ctx.fillText(
        `${sailing.code} ${sailing.name}, ${classMeta.name} · $${ticket.totalFare}.00`,
        tx,
        cardY + 344
      );

      ctx.fillStyle = '#1D3549';
      ctx.font = 'bold 24px sans-serif';
      const paxText =
        extraCount > 0
          ? `${leadPassenger.name} + ${extraCount} more`
          : `${leadPassenger.name} (${leadPassenger.age})`;
      ctx.fillText(paxText, tx, cardY + 412);
      ctx.fillText(`${classMeta.shortName} · ${seatCodes}`, tx, cardY + 448);

      ctx.fillStyle = '#7B848C';
      ctx.font = '400 16px sans-serif';
      ctx.fillText('Sample boarding pass — not valid for travel.', tx, cardY + 532);

      // Perforation line
      ctx.strokeStyle = 'rgba(29, 53, 73, 0.3)';
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(stubX, cardY + 16);
      ctx.lineTo(stubX, cardY + cardH - 16);
      ctx.stroke();
      ctx.setLineDash([]);

      // Stub content
      const sx = stubX + 122;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#D95D39';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.fillText('~ MV HALCYON ~', sx, cardY + 86);

      ctx.fillStyle = '#1D3549';
      ctx.font = 'bold 54px sans-serif';
      ctx.fillText(classMeta.shortName, sx, cardY + 210);
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(seatCodes, sx, cardY + 275);

      ctx.fillStyle = '#4B5B68';
      ctx.font = '500 20px sans-serif';
      ctx.fillText(sailing.departTime, sx, cardY + 345);

      ctx.fillStyle = '#2B7A78';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('CONFIRMED', sx, cardY + 526);

      const link = document.createElement('a');
      link.download = `halcyon-pass-${ticket.pnr.toLowerCase()}.png`;
      link.href = out.toDataURL('image/png');
      link.click();
    } finally {
      window.setTimeout(() => setSaving(false), 300);
    }
  };

  return (
    <div className="ticket-stage">
      <div className="boarding-pass-shell">
        <div className="boarding-pass-main">
          {/* Transparent Window Frame showing live 3D catamaran behind */}
          <div className="ticket-window-frame">
            <div className="ticket-window-hole">
              <span className="window-badge">{ROUTE_INFO.vessel}</span>
            </div>
          </div>

          {/* Paper boarding details */}
          <div className="ticket-body">
            <div className="ticket-header">
              <span className="ticket-brand">{ROUTE_INFO.brand}</span>
              <span className="ticket-pnr">PNR {ticket.pnr}</span>
            </div>

            <div className="ticket-route-block">
              <div className="ticket-leg">
                <span className="leg-time">{sailing.departTime}</span>
                <span className="leg-port">{ROUTE_INFO.origin}</span>
              </div>
              <div className="ticket-leg">
                <span className="leg-time">{sailing.arriveTime}</span>
                <span className="leg-port">{ROUTE_INFO.destination}</span>
              </div>
            </div>

            <div className="ticket-meta-block">
              <p>{ticket.dateLabel}</p>
              <p>
                {sailing.code} {sailing.name}, {classMeta.name}, ${ticket.totalFare}.00
              </p>
            </div>

            <div className="ticket-pax-block">
              <strong>
                {leadPassenger?.name}
                {extraCount > 0 ? ` + ${extraCount} more` : ` · ${leadPassenger?.age}`}
              </strong>
              <span>
                {classMeta.shortName} · {seatCodes}
              </span>
            </div>

            <div className="ticket-footer-note">
              Sample boarding pass, not valid for travel.
            </div>
          </div>
        </div>

        {/* Perforated Tear-off Stub */}
        <button
          type="button"
          onClick={() => setStubTorn((t) => !t)}
          title={stubTorn ? 'Reattach stub' : 'Click to tear off stub'}
          className={`ticket-stub ${stubTorn ? 'torn' : ''}`}
        >
          <div className="stub-wave-crest" aria-hidden="true">
            <svg width="46" height="20" viewBox="0 0 46 20" fill="none">
              <path
                d="M3 13C9 4 16 4 23 11C30 18 37 15 43 7"
                stroke="#D95D39"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="stub-class">{classMeta.shortName}</div>
          <div className="stub-seats">{seatCodes}</div>
          <div className="stub-time">
            <span>{classMeta.isStepFree ? 'Step-free' : 'Upper deck'}</span>
            <strong>{sailing.departTime}</strong>
          </div>
          <div className="stub-status">
            <span>{stubTorn ? 'Torn · Boarded' : 'Confirmed'}</span>
            <small className="stub-tear-hint">
              <Scissors size={12} /> {stubTorn ? 'Tap to reattach' : 'Tap to tear'}
            </small>
          </div>
        </button>
      </div>

      <div className="ticket-actions">
        <button
          type="button"
          className="btn-accent"
          onClick={handleSavePicture}
          disabled={saving}
        >
          <Download size={16} />
          <span>{saving ? 'Rendering PNG...' : 'Save as picture'}</span>
        </button>
        <button type="button" className="text-link-btn on-dark" onClick={onBookAnother}>
          <RotateCcw size={15} />
          <span>Another ticket</span>
        </button>
      </div>
    </div>
  );
}
