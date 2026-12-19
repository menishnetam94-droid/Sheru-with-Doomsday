import { useEffect, useRef } from 'react';
import { Pause, Volume2, VolumeX, Shirt, Camera, Car } from 'lucide-react';
import { ASSETS, HudSnapshot } from '../game/types';

interface GameHudProps {
  snap: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenOutfit: () => void;
  onToggleCamera: () => void;
  onEnterExitVehicle: () => void;
}

export function GameHud({
  snap,
  muted,
  onToggleMute,
  onPause,
  onOpenOutfit,
  onToggleCamera,
  onEnterExitVehicle,
}: GameHudProps) {
  const radarRef = useRef<HTMLCanvasElement | null>(null);

  // Draw live circular radar minimap
  useEffect(() => {
    const canvas = radarRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const half = size / 2;
    const range = 105; // world meters visible in radar

    ctx.clearRect(0, 0, size, size);

    // Background disk
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.fill();
    ctx.clip();

    // Subtle range grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(half, half, half * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(half, 0);
    ctx.lineTo(half, size);
    ctx.moveTo(0, half);
    ctx.lineTo(size, half);
    ctx.stroke();

    const mapPt = (wx: number, wz: number): [number, number] => {
      const dx = (wx - snap.playerX) / range;
      const dz = (wz - snap.playerZ) / range;
      const clampLen = Math.hypot(dx, dz);
      const scale = clampLen > 0.92 ? 0.92 / clampLen : 1;
      return [half + dx * scale * half, half + dz * scale * half];
    };

    // Draw radar entities
    snap.radarPoints.forEach((pt) => {
      const [px, py] = mapPt(pt.x, pt.z);
      ctx.beginPath();
      if (pt.kind === 'mansion') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(px - 3, py - 3, 6, 6);
      } else if (pt.kind === 'vehicle') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
      } else if (pt.kind === 'dollar') {
        ctx.fillStyle = '#facc15';
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.kind === 'guard') {
        ctx.fillStyle = '#ef4444';
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.kind === 'boss') {
        ctx.fillStyle = '#4ade80';
        ctx.arc(px, py, 5.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (pt.kind === 'objective') {
        ctx.strokeStyle = snap.chapter === 3 ? '#4ade80' : '#facc15';
        ctx.lineWidth = 2;
        ctx.arc(px, py, 6.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    });

    // Player direction arrow in center
    ctx.translate(half, half);
    ctx.rotate(-snap.playerYaw + Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.8, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.8, 5);
    ctx.closePath();
    ctx.fillStyle = '#f5b82e';
    ctx.fill();
    ctx.restore();

    // Outer ring border
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(245, 184, 46, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }, [snap.playerX, snap.playerZ, snap.playerYaw, snap.radarPoints, snap.chapter]);

  const hpPct = Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100));
  const enPct = Math.max(0, Math.min(100, (snap.energy / snap.maxEnergy) * 100));
  const bossPct = Math.max(0, Math.min(100, (snap.bossHp / snap.bossMaxHp) * 100));

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden p-3 sm:p-4">
      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-left: Sheru Bhai portrait + Health/Energy + Dollars + Objective */}
        <div className="flex flex-col gap-2 max-w-[270px] sm:max-w-[330px]">
          <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-slate-950/78 px-3 py-2 shadow-lg">
            <img
              src={ASSETS.sheruMansion}
              alt="शेरू भाई"
              referrerPolicy="no-referrer"
              className="h-11 w-11 rounded-lg border border-amber-400 object-cover shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-white">
                <span className="truncate">शेरू भाई</span>
                <span className="text-amber-300 tabular-nums whitespace-nowrap">$ {snap.dollars}</span>
              </div>
              {/* Health bar */}
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-sm bg-slate-800">
                <div
                  className={`h-full transition-all duration-150 ${hpPct > 40 ? 'bg-emerald-500' : 'bg-red-500'}`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              {/* Golden Roar energy bar */}
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
                <div
                  className="h-full bg-amber-400 transition-all duration-150"
                  style={{ width: `${enPct}%` }}
                />
              </div>
              <div className="mt-0.5 flex items-center justify-between text-[10px] font-medium text-slate-300 tabular-nums">
                <span>स्वास्थ्य {snap.hp}</span>
                <span>दहाड़ {snap.energy}%</span>
              </div>
            </div>
          </div>

          {/* Unboxed concise objective readout */}
          <div className="rounded-lg border border-white/10 bg-slate-950/72 px-3 py-1.5 text-white">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-amber-300">
              <span className="truncate">{snap.chapterTitleHi}</span>
              {snap.objectiveDistM > 0 && snap.mode === 'story' && (
                <span className="tabular-nums text-white shrink-0">{snap.objectiveDistM}m</span>
              )}
            </div>
            <div className="text-xs font-medium text-slate-100 leading-snug">
              {snap.objectiveHi}
            </div>
          </div>

          {/* Combo indicator */}
          {snap.comboCount >= 2 && (
            <div className="font-display text-lg font-extrabold text-amber-300 text-shadow-crisp tabular-nums">
              {snap.comboCount}× कॉम्बो!
            </div>
          )}
        </div>

        {/* Top-right: Action icons + Circular radar minimap */}
        <div className="flex flex-col items-end gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              onClick={onOpenOutfit}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-slate-950/78 text-amber-300 hover:bg-slate-900"
              title="आउटफिट"
              aria-label="आउटफिट बदलें"
            >
              <Shirt className="h-4 w-4" />
            </button>
            <button
              onClick={onToggleCamera}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-slate-950/78 text-sky-300 hover:bg-slate-900"
              title="कैमरा"
              aria-label="कैमरा कोण बदलें"
            >
              <Camera className="h-4 w-4" />
            </button>
            <button
              onClick={onToggleMute}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-slate-950/78 text-white hover:bg-slate-900"
              title={muted ? 'आवाज़ चालू करें' : 'म्यूट'}
              aria-label="आवाज़ टॉगल करें"
            >
              {muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-amber-300" />}
            </button>
            <button
              onClick={onPause}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-slate-950/78 text-white hover:bg-slate-900"
              title="रोकें"
              aria-label="गेम रोकें"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>

          <canvas
            ref={radarRef}
            width={116}
            height={116}
            className="h-[88px] w-[88px] rounded-full shadow-xl sm:h-[112px] sm:w-[112px]"
          />

          {/* Speedometer while driving */}
          {snap.inVehicle && (
            <div className="rounded-lg border border-white/15 bg-slate-950/80 px-3 py-1.5 text-right">
              <div className="text-[11px] font-semibold text-amber-300">{snap.vehicleNameHi}</div>
              <div className="font-display text-2xl font-extrabold leading-none text-white tabular-nums">
                {snap.speedKmh} <span className="text-xs font-semibold text-slate-300">km/h</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* TOP-CENTER: Doomsday Boss Health Bar during Chapter 3 */}
      {snap.bossVisible && (
        <div className="pointer-events-none fixed left-1/2 top-3 z-20 w-[min(460px,78vw)] -translate-x-1/2 rounded-xl border border-green-500/50 bg-slate-950/85 px-4 py-2.5 shadow-2xl">
          <div className="flex items-center justify-between gap-2 text-xs font-bold">
            <span className="flex items-center gap-2 text-green-400">
              <img
                src={ASSETS.doomsdayPortrait}
                alt="डूम्सडे"
                referrerPolicy="no-referrer"
                className="h-6 w-6 rounded object-cover"
              />
              {snap.bossNameHi}
            </span>
            <span className="tabular-nums text-white">
              {snap.bossHp} / {snap.bossMaxHp}
            </span>
          </div>
          <div className="mt-1.5 h-3 w-full overflow-hidden rounded-sm bg-slate-800">
            <div
              className={`h-full transition-all duration-150 ${snap.bossPhase === 2 ? 'bg-lime-400' : 'bg-green-500'}`}
              style={{ width: `${bossPct}%` }}
            />
          </div>
          {snap.bossAlertHi && (
            <div className="mt-1 text-center text-xs font-extrabold text-amber-300">
              {snap.bossAlertHi}
            </div>
          )}
        </div>
      )}

      {/* Nearby vehicle enter prompt */}
      {!snap.inVehicle && snap.nearbyVehicleNameHi && (
        <div className="pointer-events-auto fixed bottom-28 left-1/2 z-20 -translate-x-1/2 sm:bottom-24">
          <button
            onClick={onEnterExitVehicle}
            className="flex min-h-[42px] items-center gap-2 rounded-lg border border-amber-300 bg-slate-950/88 px-4 py-2 text-xs font-bold text-white shadow-xl hover:bg-slate-900 whitespace-nowrap"
          >
            <Car className="h-4 w-4 text-amber-300" />
            <span>{snap.nearbyVehicleNameHi} चलाएं (E)</span>
          </button>
        </div>
      )}

      {/* Active Hindi Dialogue Subtitle */}
      {snap.dialogue && (
        <div
          key={snap.dialogue.text}
          className="animate-dialog-in pointer-events-none fixed bottom-44 left-1/2 z-20 flex w-[min(520px,92vw)] items-center gap-3 rounded-xl border border-white/15 bg-slate-950/85 p-3 shadow-2xl sm:bottom-5"
        >
          <img
            src={snap.dialogue.portrait}
            alt={snap.dialogue.speaker}
            referrerPolicy="no-referrer"
            className={`h-11 w-11 shrink-0 rounded-lg border object-cover ${
              snap.dialogue.tone === 'villain' ? 'border-green-400' : 'border-amber-400'
            }`}
          />
          <div className="min-w-0">
            <div
              className={`text-xs font-bold ${
                snap.dialogue.tone === 'villain' ? 'text-green-400' : 'text-amber-300'
              }`}
            >
              {snap.dialogue.speaker}
            </div>
            <div className="text-sm font-medium leading-snug text-white">{snap.dialogue.text}</div>
          </div>
        </div>
      )}

      {/* Floating hit & dollar callouts */}
      {snap.callouts.map((c) => (
        <div
          key={c.id}
          style={{ left: `${c.xPercent}%`, top: `${c.yPercent}%`, color: c.color }}
          className="animate-float-up font-display pointer-events-none fixed z-30 text-xl font-extrabold text-shadow-crisp"
        >
          {c.text}
        </div>
      ))}
    </div>
  );
}
