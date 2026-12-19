import { X, Check, Crown, Glasses, RotateCcw, Home, Compass, Play } from 'lucide-react';
import { ASSETS, OUTFITS, OutfitId, SaveData, TouchMode } from '../game/types';

interface OutfitModalProps {
  save: SaveData;
  onSelectOutfit: (id: OutfitId) => void;
  onToggleCrown: () => void;
  onToggleGlasses: () => void;
  onClose: () => void;
}

export function OutfitModal({ save, onSelectOutfit, onToggleCrown, onToggleGlasses, onClose }: OutfitModalProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="hud-scroll max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-white/15 bg-slate-900 p-5 text-white shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-amber-300">शेरू भाई वॉर्डरोब</h2>
            <p className="text-xs text-slate-300 tabular-nums">उपलब्ध डॉलर: $ {save.totalDollars}</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-slate-800 hover:bg-slate-700"
            aria-label="बंद करें"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {OUTFITS.map((o) => {
            const unlocked = save.unlockedOutfits.includes(o.id);
            const selected = save.selectedOutfit === o.id;
            const canBuy = save.totalDollars >= o.cost;
            return (
              <button
                key={o.id}
                onClick={() => onSelectOutfit(o.id)}
                disabled={!unlocked && !canBuy}
                className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                  selected
                    ? 'border-amber-400 bg-slate-800'
                    : unlocked || canBuy
                      ? 'border-white/10 bg-slate-800/50 hover:bg-slate-800'
                      : 'border-white/5 bg-slate-950/50 opacity-60'
                }`}
              >
                <span
                  className="h-10 w-10 shrink-0 rounded-lg border-2"
                  style={{ backgroundColor: o.swatchHex, borderColor: selected ? '#f5b82e' : 'rgba(255,255,255,0.2)' }}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-white">{o.nameHi}</div>
                  <div className="text-xs text-slate-300">{o.descHi}</div>
                </div>
                <div className="shrink-0 text-xs font-bold">
                  {selected ? (
                    <span className="flex items-center gap-1 text-amber-300">
                      <Check className="h-4 w-4" /> पहना हुआ
                    </span>
                  ) : unlocked ? (
                    <span className="text-slate-200">चुनें</span>
                  ) : (
                    <span className="text-emerald-400 tabular-nums">$ {o.cost} में खोलें</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Accessories */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            onClick={onToggleCrown}
            className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-xs font-bold transition-colors ${
              save.hasCrown
                ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                : 'border-white/15 bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Crown className="h-4 w-4" />
            <span>शाही ताज: {save.hasCrown ? 'चालू' : 'बंद'}</span>
          </button>

          <button
            onClick={onToggleGlasses}
            className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-xs font-bold transition-colors ${
              save.hasGlasses
                ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                : 'border-white/15 bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Glasses className="h-4 w-4" />
            <span>काला चश्मा: {save.hasGlasses ? 'चालू' : 'बंद'}</span>
          </button>
        </div>

        <button
          onClick={onClose}
          className="mt-5 min-h-[44px] w-full rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
        >
          तैयार!
        </button>
      </div>
    </div>
  );
}

interface ControlsModalProps {
  touchMode: TouchMode;
  voiceEnabled: boolean;
  onChangeTouchMode: (mode: TouchMode) => void;
  onToggleVoice: () => void;
  onClose: () => void;
}

export function ControlsModal({
  touchMode,
  voiceEnabled,
  onChangeTouchMode,
  onToggleVoice,
  onClose,
}: ControlsModalProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="hud-scroll max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-white/15 bg-slate-900 p-5 text-white shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
          <h2 className="font-display text-2xl font-extrabold text-amber-300">गेम कंट्रोल गाइड</h2>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-slate-800 hover:bg-slate-700"
            aria-label="बंद करें"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between border-b border-white/10 pb-2">
            <span className="text-slate-300">चलना / गाड़ी चलाना</span>
            <span className="font-bold text-white">WASD / ऐरो / जॉयस्टिक</span>
          </div>
          <div className="flex justify-between border-b border-white/10 pb-2">
            <span className="text-slate-300">मुक्का / 3-हिट कॉम्बो</span>
            <span className="font-bold text-white">J / माउस क्लिक / मुक्का बटन</span>
          </div>
          <div className="flex justify-between border-b border-white/10 pb-2">
            <span className="text-slate-300">गोल्डन दहाड़ (डॉलर ब्लास्ट)</span>
            <span className="font-bold text-amber-300">Q / दहाड़ बटन</span>
          </div>
          <div className="flex justify-between border-b border-white/10 pb-2">
            <span className="text-slate-300">कूदना / ब्रेक</span>
            <span className="font-bold text-white">Space / कूद बटन</span>
          </div>
          <div className="flex justify-between border-b border-white/10 pb-2">
            <span className="text-slate-300">गाड़ी में बैठें / उतरें</span>
            <span className="font-bold text-white">E या F / गाड़ी बटन</span>
          </div>
          <div className="flex justify-between border-b border-white/10 pb-2">
            <span className="text-slate-300">दौड़ना / टर्बो बूस्ट</span>
            <span className="font-bold text-white">Shift / बूस्ट बटन</span>
          </div>
          <div className="flex justify-between pb-1">
            <span className="text-slate-300">कैमरा घुमाएं / कोण बदलें</span>
            <span className="font-bold text-white">माउस ड्रैग / C</span>
          </div>
        </div>

        {/* Touch controls preference */}
        <div className="mt-5">
          <div className="mb-2 text-xs font-bold text-slate-300">ऑन-स्क्रीन टच कंट्रोल</div>
          <div className="grid grid-cols-3 gap-2">
            {([
              ['auto', 'ऑटो'],
              ['on', 'हमेशा चालू'],
              ['off', 'बंद'],
            ] as Array<[TouchMode, string]>).map(([m, label]) => (
              <button
                key={m}
                onClick={() => onChangeTouchMode(m)}
                className={`min-h-[40px] rounded-lg border px-2 py-2 text-xs font-bold ${
                  touchMode === m
                    ? 'border-amber-400 bg-amber-400 text-slate-950'
                    : 'border-white/15 bg-slate-800 text-white hover:bg-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Hindi Voice synthesis toggle */}
        <button
          onClick={onToggleVoice}
          className="mt-4 flex min-h-[42px] w-full items-center justify-between rounded-lg border border-white/15 bg-slate-800 px-4 py-2 text-xs font-bold hover:bg-slate-700"
        >
          <span>हिंदी डायलॉग आवाज़ (एक डॉलर!)</span>
          <span className={voiceEnabled ? 'text-emerald-400' : 'text-slate-400'}>
            {voiceEnabled ? 'चालू' : 'बंद'}
          </span>
        </button>

        <button
          onClick={onClose}
          className="mt-5 min-h-[44px] w-full rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
        >
          समझ गया
        </button>
      </div>
    </div>
  );
}

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenControls: () => void;
  onHome: () => void;
}

export function PauseModal({ onResume, onRestart, onOpenControls, onHome }: PauseModalProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="w-full max-w-sm rounded-xl border border-white/15 bg-slate-900 p-6 text-center text-white shadow-2xl">
        <h2 className="font-display text-3xl font-extrabold text-amber-300">गेम रुका है</h2>
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            onClick={onResume}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
          >
            <Play className="h-4 w-4 fill-slate-950" />
            <span>जारी रखें</span>
          </button>
          <button
            onClick={onRestart}
            className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-slate-800 px-5 py-2 text-sm font-bold hover:bg-slate-700"
          >
            <RotateCcw className="h-4 w-4" />
            <span>फिर से शुरू करें</span>
          </button>
          <button
            onClick={onOpenControls}
            className="min-h-[42px] rounded-lg border border-white/15 bg-slate-800 px-5 py-2 text-sm font-bold hover:bg-slate-700"
          >
            कंट्रोल सेटिंग्स
          </button>
          <button
            onClick={onHome}
            className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-white/10 bg-slate-950 px-5 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800"
          >
            <Home className="h-4 w-4" />
            <span>मुख्य स्क्रीन</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface OutcomeModalProps {
  outcome: 'victory' | 'defeat';
  score: number;
  sessionDollars: number;
  elapsedSec: number;
  onReplay: () => void;
  onFreeRoam: () => void;
  onHome: () => void;
}

export function OutcomeModal({
  outcome,
  score,
  sessionDollars,
  elapsedSec,
  onReplay,
  onFreeRoam,
  onHome,
}: OutcomeModalProps) {
  const isWin = outcome === 'victory';
  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/72 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-white/15 bg-slate-900 text-white shadow-2xl">
        <div className="relative h-44 w-full">
          <img
            src={isWin ? ASSETS.familyPoster : ASSETS.doomsdayPortrait}
            alt={isWin ? 'शेरू भाई परिवार की जीत' : 'डूम्सडे'}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/30 to-transparent" />
          <div className="absolute bottom-3 left-5 right-5">
            <h2 className={`font-display text-3xl font-extrabold ${isWin ? 'text-amber-300' : 'text-red-400'}`}>
              {isWin ? 'शाबाश! शेरू भाई जीत गए!' : 'हार गए — दोबारा उठो शेरू!'}
            </h2>
          </div>
        </div>

        <div className="p-5">
          <p className="text-sm text-slate-200">
            {isWin
              ? 'डूम्सडे को हराकर आपने अपनी पत्नी और परिवार को सुरक्षित बचा लिया! अब फ्री रोम में पूरा शहर आज़ादी से घूमें।'
              : 'डूम्सडे का वार बहुत तेज़ था! फिर से कोशिश करें और गोल्डन दहाड़ से उसे सबक सिखाएं।'}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2 border-y border-white/10 py-3 text-center">
            <div>
              <div className="text-[11px] text-slate-400">स्कोर</div>
              <div className="font-display text-xl font-extrabold text-white tabular-nums">{score}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">मिले डॉलर</div>
              <div className="font-display text-xl font-extrabold text-amber-300 tabular-nums">$ {sessionDollars}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">समय</div>
              <div className="font-display text-xl font-extrabold text-sky-300 tabular-nums">
                {mins}:{secs.toString().padStart(2, '0')}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            {isWin && (
              <button
                onClick={onFreeRoam}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
              >
                <Compass className="h-4 w-4" />
                <span>फ्री रोम में शहर घूमें</span>
              </button>
            )}
            <button
              onClick={onReplay}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-extrabold ${
                isWin
                  ? 'border border-white/15 bg-slate-800 text-white hover:bg-slate-700'
                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
              }`}
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isWin ? 'फिर से खेलें' : 'दोबारा कोशिश करें'}</span>
            </button>
            <button
              onClick={onHome}
              className="min-h-[40px] rounded-lg border border-white/10 bg-slate-950 px-5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              मुख्य स्क्रीन
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
