import { ChevronRight, SkipForward } from 'lucide-react';
import { STORY_SLIDES } from '../game/types';

interface CutsceneOverlayProps {
  slideIndex: number;
  onNext: () => void;
  onSkip: () => void;
}

export function CutsceneOverlay({ slideIndex, onNext, onSkip }: CutsceneOverlayProps) {
  const slide = STORY_SLIDES[slideIndex] || STORY_SLIDES[0];
  const isVillain = slide.speakerHi === 'डूम्सडे';
  const isLast = slideIndex >= STORY_SLIDES.length - 1;

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex flex-col justify-between p-4 sm:p-8">
      {/* Subtle scrim so live 3D camera cuts stay visible behind card */}
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-slate-950/55" />

      {/* Top bar: progress & skip */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="text-xs font-semibold text-white text-shadow-crisp sm:text-sm">
          <span>{slide.chapterLabel}</span>
          <span className="mx-2 text-white/50">·</span>
          <span className="tabular-nums text-amber-300">
            {slideIndex + 1} / {STORY_SLIDES.length}
          </span>
        </div>

        <button
          onClick={onSkip}
          className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/25 bg-slate-950/80 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-900 whitespace-nowrap"
        >
          <span>सीधे खेलें</span>
          <SkipForward className="h-4 w-4 text-amber-300" />
        </button>
      </div>

      {/* Bottom cinematic dialogue panel with attached artwork */}
      <div className="relative z-10 mx-auto w-full max-w-4xl overflow-hidden rounded-xl border border-white/15 bg-slate-950/88 shadow-2xl">
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="relative h-44 w-full bg-slate-900 md:col-span-5 md:h-auto">
            <img
              src={slide.image}
              alt={slide.titleHi}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-slate-950/60" />
          </div>

          <div className="flex flex-col justify-between gap-4 p-5 md:col-span-7 sm:p-6">
            <div>
              <div className="text-xs font-bold tracking-wide text-amber-300">
                {slide.speakerHi}
              </div>
              <h2 className="font-display mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                {slide.titleHi}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-100">
                “{slide.dialogueHi}”
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-3">
              <div className="flex items-center gap-2">
                {STORY_SLIDES.map((s, idx) => (
                  <span
                    key={s.id}
                    className={`h-1.5 rounded-sm transition-all ${
                      idx === slideIndex
                        ? isVillain
                          ? 'w-8 bg-green-400'
                          : 'w-8 bg-amber-400'
                        : 'w-3 bg-white/30'
                    }`}
                  />
                ))}
              </div>

              <button
                onClick={onNext}
                className={`flex min-h-[44px] items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-extrabold transition-colors whitespace-nowrap ${
                  isVillain
                    ? 'bg-green-500 text-slate-950 hover:bg-green-400'
                    : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                }`}
              >
                <span>{isLast ? 'मिशन शुरू करें' : 'आगे बढ़ें'}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
