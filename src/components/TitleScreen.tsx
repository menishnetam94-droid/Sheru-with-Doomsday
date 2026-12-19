import { Play, Compass, BookOpen, Shirt, Gamepad2, Volume2, VolumeX } from 'lucide-react';
import { ASSETS, SaveData } from '../game/types';

interface TitleScreenProps {
  save: SaveData;
  onStartStory: () => void;
  onStartFreeRoam: () => void;
  onOpenOutfit: () => void;
  onOpenControls: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  save,
  onStartStory,
  onStartFreeRoam,
  onOpenOutfit,
  onOpenControls,
  onToggleMute,
}: TitleScreenProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-8">
      {/* Subtle top-bottom scrim so live 3D mansion shines in center */}
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-slate-950/60 via-transparent to-slate-950/80" />

      {/* Top row: quiet unboxed stats + audio button */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-white text-shadow-crisp">
          <span className="text-amber-300 tabular-nums">$ {save.totalDollars} डॉलर</span>
          <span className="text-white/50" aria-hidden="true">·</span>
          <span className="tabular-nums">सर्वश्रेष्ठ स्कोर: {save.highScore}</span>
        </div>

        <button
          onClick={onToggleMute}
          className="pointer-events-auto flex items-center gap-2 rounded-lg border border-white/20 bg-slate-950/75 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-900 whitespace-nowrap shrink-0 min-h-[40px]"
          aria-label={save.muted ? 'आवाज़ चालू करें' : 'आवाज़ बंद करें'}
        >
          {save.muted ? <VolumeX className="h-4 w-4 text-amber-300" /> : <Volume2 className="h-4 w-4 text-amber-300" />}
          <span>{save.muted ? 'म्यूट' : 'आवाज़'}</span>
        </button>
      </div>

      {/* Bottom editorial hero split over live 3D scene */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col gap-5 md:flex-row md:items-end md:justify-between">
        {/* Left: Character matchup showcase + Hindi title */}
        <div className="flex flex-col gap-3">
          {/* Compact matchup portrait strip using user's uploaded images */}
          <div className="flex items-center gap-2.5">
            <img
              src={ASSETS.sheruMansion}
              alt="शेरू भाई"
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-lg border-2 border-amber-400 object-cover shadow-lg sm:h-16 sm:w-16"
            />
            <img
              src={ASSETS.familyPoster}
              alt="शेरू भाई और परिवार"
              referrerPolicy="no-referrer"
              className="h-14 w-20 rounded-lg border border-white/40 object-cover shadow-lg sm:h-16 sm:w-24"
            />
            <span className="font-display px-1 text-lg font-extrabold text-amber-300 text-shadow-crisp">
              बनाम
            </span>
            <img
              src={ASSETS.doomsdayPortrait}
              alt="डूम्सडे"
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-lg border-2 border-green-500 object-cover shadow-lg sm:h-16 sm:w-16"
            />
          </div>

          <div>
            <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight text-white text-shadow-hero sm:text-5xl md:text-6xl">
              शेरू भाई: <span className="text-amber-300">एक डॉलर</span>
            </h1>
            <p className="mt-1 max-w-xl text-sm font-medium text-slate-100 text-shadow-crisp sm:text-base">
              बनाम डूम्सडे — लग्ज़री हवेली, नीली रॉयल बाइक, सुपरकार और परिवार को बचाने का 3D ओपन-वर्ल्ड महायुद्ध।
            </p>
          </div>
        </div>

        {/* Right: Primary CTAs */}
        <div className="pointer-events-auto flex flex-col gap-2.5 sm:min-w-[260px]">
          <button
            onClick={onStartStory}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-6 py-3 text-base font-extrabold text-slate-950 shadow-xl transition-transform hover:scale-[1.02] hover:bg-amber-300 active:scale-[0.99] whitespace-nowrap"
          >
            <Play className="h-5 w-5 fill-slate-950" />
            <span>स्टोरी खेल शुरू करें</span>
          </button>

          <button
            onClick={onStartFreeRoam}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/25 bg-slate-950/80 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-slate-900 whitespace-nowrap"
          >
            <Compass className="h-4 w-4 text-sky-300" />
            <span>फ्री रोम: शहर घूमें</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onOpenOutfit}
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-slate-950/75 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-900 whitespace-nowrap"
            >
              <Shirt className="h-4 w-4 text-amber-300" />
              <span>आउटफिट</span>
            </button>
            <button
              onClick={onOpenControls}
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-slate-950/75 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-900 whitespace-nowrap"
            >
              <Gamepad2 className="h-4 w-4 text-emerald-300" />
              <span>कंट्रोल</span>
            </button>
          </div>
          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-200/85 text-shadow-crisp">
            <BookOpen className="h-3.5 w-3.5" />
            <span>3 अध्याय · रॉयल बाइक · डूम्सडे बॉस</span>
          </div>
        </div>
      </div>
    </div>
  );
}
