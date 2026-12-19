import { useCallback, useEffect, useRef, useState } from 'react';
import { SheruGameEngine } from './game/engine';
import { loadSaveData, persistSaveData } from './game/storage';
import { soundEngine } from './game/audio';
import { HudSnapshot, OUTFITS, OutfitId, SaveData, TouchMode } from './game/types';
import { TitleScreen } from './components/TitleScreen';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { GameHud } from './components/GameHud';
import { TouchControls } from './components/TouchControls';
import { ControlsModal, OutfitModal, OutcomeModal, PauseModal } from './components/Modals';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  mode: 'story',
  hp: 100,
  maxHp: 100,
  energy: 65,
  maxEnergy: 100,
  dollars: 0,
  sessionDollars: 0,
  score: 0,
  comboCount: 0,
  chapter: 1,
  chapterTitleHi: 'अध्याय 1: बाज़ार की गश्त',
  objectiveHi: 'शुरू करने के लिए तैयार',
  objectiveDistM: 0,
  enemiesAlive: 4,
  enemiesTotal: 4,
  bossHp: 320,
  bossMaxHp: 320,
  bossNameHi: 'डूम्सडे',
  bossPhase: 1,
  bossAlertHi: '',
  bossVisible: false,
  inVehicle: null,
  vehicleNameHi: '',
  speedKmh: 0,
  nearbyVehicleNameHi: null,
  nearbyVehicleType: null,
  playerX: 0,
  playerZ: -63,
  playerYaw: 0,
  elapsedSec: 0,
  dialogue: null,
  radarPoints: [],
  callouts: [],
  webglError: null,
  outfitId: 'white_gold',
  hasCrown: false,
  hasGlasses: true,
};

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 860;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SheruGameEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const [hud, setHud] = useState<HudSnapshot>({
    ...INITIAL_HUD,
    dollars: save.totalDollars,
    outfitId: save.selectedOutfit,
    hasCrown: save.hasCrown,
    hasGlasses: save.hasGlasses,
  });
  const [cutsceneSlide, setCutsceneSlide] = useState(0);
  const [showOutfit, setShowOutfit] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [isTouchCapable, setIsTouchCapable] = useState<boolean>(detectTouchDevice);

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      saveRef.current = next;
      persistSaveData(next);
      return next;
    });
  }, []);

  // Sync audio settings
  useEffect(() => {
    soundEngine.setMuted(save.muted);
    soundEngine.setVoiceEnabled(save.voiceEnabled);
  }, [save.muted, save.voiceEnabled]);

  // Listen to resize for auto touch controls detection
  useEffect(() => {
    const onResize = () => setIsTouchCapable(detectTouchDevice());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Mount Three.js engine once inside isolated container
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const initial = saveRef.current;
    const engine = new SheruGameEngine(
      el,
      {
        totalDollars: initial.totalDollars,
        outfitId: initial.selectedOutfit,
        hasCrown: initial.hasCrown,
        hasGlasses: initial.hasGlasses,
      },
      (snap) => {
        setHud(snap);
        setCutsceneSlide(engine.getCutsceneIndex());
      },
      (progress) => {
        updateSave((prev) => {
          const nextDollars = prev.totalDollars + (progress.dollarsDelta ?? 0);
          const nextScore = progress.score !== undefined ? Math.max(prev.highScore, progress.score) : prev.highScore;
          const nextTime =
            progress.elapsedSec !== undefined
              ? prev.bestTimeSec === null
                ? Math.round(progress.elapsedSec)
                : Math.min(prev.bestTimeSec, Math.round(progress.elapsedSec))
              : prev.bestTimeSec;
          return {
            ...prev,
            totalDollars: Math.max(prev.totalDollars, nextDollars),
            highScore: nextScore,
            bestTimeSec: nextTime,
            freeRoamUnlocked: prev.freeRoamUnlocked || Boolean(progress.freeRoamUnlocked),
          };
        });
      }
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [updateSave]);

  const handleToggleMute = useCallback(() => {
    updateSave((prev) => ({ ...prev, muted: !prev.muted }));
  }, [updateSave]);

  const handleToggleVoice = useCallback(() => {
    updateSave((prev) => ({ ...prev, voiceEnabled: !prev.voiceEnabled }));
  }, [updateSave]);

  const handleChangeTouchMode = useCallback(
    (touchMode: TouchMode) => {
      updateSave((prev) => ({ ...prev, touchMode }));
    },
    [updateSave]
  );

  const handleSelectOutfit = useCallback(
    (id: OutfitId) => {
      const outfit = OUTFITS.find((o) => o.id === id);
      if (!outfit) return;
      const current = saveRef.current;
      const unlocked = current.unlockedOutfits.includes(id);

      if (!unlocked) {
        if (current.totalDollars < outfit.cost) return;
        updateSave((prev) => {
          const nextDollars = prev.totalDollars - outfit.cost;
          const nextUnlocked = prev.unlockedOutfits.includes(id)
            ? prev.unlockedOutfits
            : [...prev.unlockedOutfits, id];
          engineRef.current?.setDollarsTotal(nextDollars);
          engineRef.current?.setOutfit(id, prev.hasCrown, prev.hasGlasses);
          return {
            ...prev,
            totalDollars: nextDollars,
            unlockedOutfits: nextUnlocked,
            selectedOutfit: id,
          };
        });
      } else {
        updateSave((prev) => {
          engineRef.current?.setOutfit(id, prev.hasCrown, prev.hasGlasses);
          return { ...prev, selectedOutfit: id };
        });
      }
    },
    [updateSave]
  );

  const handleToggleCrown = useCallback(() => {
    updateSave((prev) => {
      const nextCrown = !prev.hasCrown;
      engineRef.current?.setOutfit(prev.selectedOutfit, nextCrown, prev.hasGlasses);
      return { ...prev, hasCrown: nextCrown };
    });
  }, [updateSave]);

  const handleToggleGlasses = useCallback(() => {
    updateSave((prev) => {
      const nextGlasses = !prev.hasGlasses;
      engineRef.current?.setOutfit(prev.selectedOutfit, prev.hasCrown, nextGlasses);
      return { ...prev, hasGlasses: nextGlasses };
    });
  }, [updateSave]);

  const showTouchControls =
    hud.phase === 'playing' &&
    !showOutfit &&
    !showControls &&
    (save.touchMode === 'on' || (save.touchMode === 'auto' && isTouchCapable));

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-sky-300">
      {/* Isolated WebGL canvas container (never re-created on React HUD updates) */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Graceful WebGL fallback */}
      {hud.webglError && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/90 p-6 text-center text-white">
          <h2 className="font-display text-2xl font-extrabold text-amber-300">3D ग्राफिक्स समस्या</h2>
          <p className="mt-2 max-w-md text-sm text-slate-200">{hud.webglError}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 min-h-[44px] rounded-lg bg-amber-400 px-6 py-2.5 text-sm font-extrabold text-slate-950"
          >
            पुनः प्रयास करें
          </button>
        </div>
      )}

      {/* Title Screen */}
      {hud.phase === 'title' && (
        <TitleScreen
          save={save}
          onStartStory={() => engineRef.current?.startCutscene()}
          onStartFreeRoam={() => engineRef.current?.startGame('free_roam')}
          onOpenOutfit={() => setShowOutfit(true)}
          onOpenControls={() => setShowControls(true)}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Story Cutscene */}
      {hud.phase === 'cutscene' && (
        <CutsceneOverlay
          slideIndex={cutsceneSlide}
          onNext={() => engineRef.current?.nextCutsceneSlide()}
          onSkip={() => engineRef.current?.startGame('story')}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud.phase === 'playing' && (
        <>
          <GameHud
            snap={hud}
            muted={save.muted}
            onToggleMute={handleToggleMute}
            onPause={() => engineRef.current?.setPaused(true)}
            onOpenOutfit={() => {
              engineRef.current?.setPaused(true);
              setShowOutfit(true);
            }}
            onToggleCamera={() => engineRef.current?.toggleCameraView()}
            onEnterExitVehicle={() => engineRef.current?.triggerEnterExitVehicle()}
          />
          <TouchControls
            visible={showTouchControls}
            inVehicle={hud.inVehicle}
            energy={hud.energy}
            hasNearbyVehicle={Boolean(hud.nearbyVehicleNameHi)}
            onJoystick={(x, y) => engineRef.current?.setTouchJoystick(x, y)}
            onBoost={(active) => engineRef.current?.setTouchBoost(active)}
            onAttack={() => engineRef.current?.triggerAttack()}
            onRoar={() => engineRef.current?.triggerGoldenRoar()}
            onJump={() => engineRef.current?.triggerJump()}
            onEnterExit={() => engineRef.current?.triggerEnterExitVehicle()}
            onHorn={() => engineRef.current?.triggerHorn()}
          />
        </>
      )}

      {/* Pause Modal */}
      {hud.phase === 'paused' && !showOutfit && !showControls && (
        <PauseModal
          onResume={() => engineRef.current?.setPaused(false)}
          onRestart={() => engineRef.current?.startGame(hud.mode)}
          onOpenControls={() => setShowControls(true)}
          onHome={() => engineRef.current?.returnToTitle()}
        />
      )}

      {/* Outfit Customization Modal */}
      {showOutfit && (
        <OutfitModal
          save={save}
          onSelectOutfit={handleSelectOutfit}
          onToggleCrown={handleToggleCrown}
          onToggleGlasses={handleToggleGlasses}
          onClose={() => {
            setShowOutfit(false);
            if (hud.phase === 'paused') engineRef.current?.setPaused(false);
          }}
        />
      )}

      {/* Controls Modal */}
      {showControls && (
        <ControlsModal
          touchMode={save.touchMode}
          voiceEnabled={save.voiceEnabled}
          onChangeTouchMode={handleChangeTouchMode}
          onToggleVoice={handleToggleVoice}
          onClose={() => setShowControls(false)}
        />
      )}

      {/* Victory / Defeat Outcome Modal */}
      {(hud.phase === 'victory' || hud.phase === 'defeat') && (
        <OutcomeModal
          outcome={hud.phase}
          score={hud.score}
          sessionDollars={hud.sessionDollars}
          elapsedSec={hud.elapsedSec}
          onReplay={() => engineRef.current?.startGame('story')}
          onFreeRoam={() => engineRef.current?.startGame('free_roam')}
          onHome={() => engineRef.current?.returnToTitle()}
        />
      )}
    </div>
  );
}
