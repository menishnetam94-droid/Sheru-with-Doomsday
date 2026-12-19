import { useRef, useState } from 'react';
import { Car, Flame, ArrowUp, Volume2, Zap } from 'lucide-react';
import { VehicleType } from '../game/types';

interface TouchControlsProps {
  visible: boolean;
  inVehicle: VehicleType | null;
  energy: number;
  hasNearbyVehicle: boolean;
  onJoystick: (x: number, y: number) => void;
  onBoost: (active: boolean) => void;
  onAttack: () => void;
  onRoar: () => void;
  onJump: () => void;
  onEnterExit: () => void;
  onHorn: () => void;
}

export function TouchControls({
  visible,
  inVehicle,
  energy,
  hasNearbyVehicle,
  onJoystick,
  onBoost,
  onAttack,
  onRoar,
  onJump,
  onEnterExit,
  onHorn,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  if (!visible) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > maxR) {
      dx = (dx / len) * maxR;
      dy = (dy / len) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onJoystick(dx / maxR, dy / maxR);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  const roarReady = energy >= 35;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between p-4 pb-6 sm:p-6">
      {/* Left Virtual Thumbstick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          pointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-white/30 bg-slate-950/55 shadow-xl touch-none sm:h-32 sm:w-32"
        aria-label="मूवमेंट जॉयस्टिक"
      >
        <div
          className="h-12 w-12 rounded-full border-2 border-amber-300 bg-amber-400/80 shadow-md"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Right Context-Aware Action Buttons */}
      <div className="pointer-events-auto grid grid-cols-2 gap-2.5">
        {inVehicle ? (
          <>
            <button
              onPointerDown={() => onBoost(true)}
              onPointerUp={() => onBoost(false)}
              onPointerCancel={() => onBoost(false)}
              onPointerLeave={() => onBoost(false)}
              className="flex h-14 w-16 flex-col items-center justify-center rounded-xl border border-amber-300/70 bg-amber-400/90 text-slate-950 font-extrabold shadow-lg active:scale-95"
            >
              <Zap className="h-5 w-5" />
              <span className="text-[10px]">बूस्ट</span>
            </button>
            <button
              onClick={onHorn}
              className="flex h-14 w-16 flex-col items-center justify-center rounded-xl border border-white/30 bg-slate-950/78 text-white font-bold shadow-lg active:scale-95"
            >
              <Volume2 className="h-5 w-5 text-sky-300" />
              <span className="text-[10px]">हॉर्न</span>
            </button>
            <button
              onClick={onEnterExit}
              className="col-span-2 flex h-12 items-center justify-center gap-1.5 rounded-xl border border-white/30 bg-slate-950/85 px-4 text-xs font-bold text-amber-300 shadow-lg active:scale-95"
            >
              <Car className="h-4 w-4" />
              <span>गाड़ी से उतरें</span>
            </button>
          </>
        ) : (
          <>
            <button
              onClick={onRoar}
              className={`flex h-14 w-16 flex-col items-center justify-center rounded-xl border font-extrabold shadow-lg active:scale-95 ${
                roarReady
                  ? 'border-amber-300 bg-amber-400/95 text-slate-950'
                  : 'border-white/20 bg-slate-950/65 text-slate-400'
              }`}
            >
              <Flame className="h-5 w-5" />
              <span className="text-[10px]">दहाड़</span>
            </button>
            <button
              onClick={onJump}
              className="flex h-14 w-16 flex-col items-center justify-center rounded-xl border border-white/30 bg-slate-950/78 text-white font-bold shadow-lg active:scale-95"
            >
              <ArrowUp className="h-5 w-5 text-sky-300" />
              <span className="text-[10px]">कूद</span>
            </button>
            <button
              onClick={onAttack}
              className="flex h-14 w-16 flex-col items-center justify-center rounded-xl border border-red-300/70 bg-red-600/90 text-white font-extrabold shadow-lg active:scale-95"
            >
              <span className="text-sm leading-none">मुक्का</span>
              <span className="mt-0.5 text-[10px]">कॉम्बो</span>
            </button>
            <button
              onClick={onEnterExit}
              className={`flex h-14 w-16 flex-col items-center justify-center rounded-xl border font-bold shadow-lg active:scale-95 ${
                hasNearbyVehicle
                  ? 'border-amber-300 bg-slate-950/88 text-amber-300'
                  : 'border-white/15 bg-slate-950/55 text-slate-400'
              }`}
            >
              <Car className="h-5 w-5" />
              <span className="text-[10px]">गाड़ी</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
