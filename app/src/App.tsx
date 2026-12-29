import React, { useEffect, useMemo, useState } from "react";
import { CASES } from "./data/cases";
import type {
  CaseResult,
  CctvCameraId,
  DeskCameraMode,
  GameSettings,
  ScreenRoute,
  StationId,
  VerdictType,
} from "./types";
import {
  computeRunStats,
  evaluateStickerTap,
  evaluateVerdict,
  hasCompletedRequiredStations,
  shuffleCaseIds,
} from "./utils/engine";
import {
  playBootRelay,
  playCctvBlip,
  playChairSlide,
  playChatPop,
  playDialTick,
  playDoorSlam,
  playFlashlightClick,
  playIntelFootsteps,
  playIntelJumpscare,
  playSafeChime,
  playStampThud,
  playStickerPrankBlast,
  playThreatBeep,
  setHorrorAmbience,
} from "./utils/audio";
import { MainMenu } from "./components/MainMenu";
import { BootSequence } from "./components/BootSequence";
import { CctvOverlay } from "./components/CctvOverlay";
import { DeskScene3D } from "./components/DeskScene3D";
import { StationFileLab } from "./components/stations/StationFileLab";
import { StationPhone } from "./components/stations/StationPhone";
import { StationLinkQris } from "./components/stations/StationLinkQris";
import { StationAudioDeck } from "./components/stations/StationAudioDeck";
import { ReportCard } from "./components/ReportCard";
import GlitchText from "./components/reactbits/GlitchText";
import {
  AlertIcon,
  CctvIcon,
  CheckIcon,
  EyeIcon,
  FlashlightIcon,
  LampOffIcon,
  LampOnIcon,
  LockIcon,
  MenuIcon,
  UnlockIcon,
} from "./components/Icons";
import Noise from "./components/reactbits/Noise";
import Counter from "./components/reactbits/Counter";
import SquishSwitch from "./components/reactbits/SquishSwitch";
import StickerPeel from "./components/reactbits/StickerPeel";

const SAVE_KEY = "tahantipu_2027_save_v2";
const SETTINGS_KEY = "tahantipu_2027_settings_v1";
const BASE_URL = import.meta.env?.BASE_URL ?? "/";

interface SavedState {
  deckOrder: string[];
  activeDeckPos: number;
  powerPct: number;
  results: Record<string, CaseResult>;
  visitedMap: Record<string, StationId[]>;
  audioTriggeredMap: Record<string, boolean>;
  safeWhisperMap: Record<string, boolean>;
  earphoneSavedMap: Record<string, boolean>;
  guideDismissed?: boolean;
}

const DEFAULT_SETTINGS: GameSettings = {
  muted: false,
  ambienceEnabled: true,
  horrorMode: true,
  filmGrain: true,
};

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<GameSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadSavedState(): SavedState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedState>;
    const validIds = new Set(CASES.map((c) => c.id));
    const deck = (parsed.deckOrder ?? []).filter((id) => validIds.has(id));
    const missing = CASES.map((c) => c.id).filter((id) => !deck.includes(id));
    const mergedDeck = [...deck, ...missing];
    return {
      deckOrder: mergedDeck.length > 0 ? mergedDeck : shuffleCaseIds(CASES),
      activeDeckPos: Math.min(
        Math.max(0, parsed.activeDeckPos ?? 0),
        Math.max(0, mergedDeck.length - 1)
      ),
      powerPct: typeof parsed.powerPct === "number" ? parsed.powerPct : 100,
      results: parsed.results ?? {},
      visitedMap: parsed.visitedMap ?? {},
      audioTriggeredMap: parsed.audioTriggeredMap ?? {},
      safeWhisperMap: parsed.safeWhisperMap ?? {},
      earphoneSavedMap: parsed.earphoneSavedMap ?? {},
      guideDismissed: Boolean(parsed.guideDismissed),
    };
  } catch {
    return null;
  }
}

const STATION_META: Record<StationId, { num: string; short: string; full: string }> = {
  file: { num: "①", short: "Bedah File", full: "Laptop Bedah File & AI" },
  hp: { num: "②", short: "Layar HP", full: "Layar HP & Konteks Chat" },
  link: { num: "③", short: "Link & QRIS", full: "Monitor Analisis Link, QRIS & CekFakta" },
  audio: { num: "④", short: "Rak Audio", full: "Rak Audio PVM & VU Harga Diri" },
};

export const App: React.FC = () => {
  const initialSave = useMemo(() => loadSavedState(), []);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [screen, setScreen] = useState<ScreenRoute>("menu");
  const [showReport, setShowReport] = useState(false);
  const [showGuide, setShowGuide] = useState(!(initialSave?.guideDismissed ?? false));

  const [deckOrder, setDeckOrder] = useState<string[]>(
    () => initialSave?.deckOrder ?? shuffleCaseIds(CASES)
  );
  const [activeDeckPos, setActiveDeckPos] = useState<number>(initialSave?.activeDeckPos ?? 0);
  const [cameraMode, setCameraMode] = useState<DeskCameraMode>("overview");

  const [results, setResults] = useState<Record<string, CaseResult>>(initialSave?.results ?? {});
  const [visitedMap, setVisitedMap] = useState<Record<string, StationId[]>>(
    initialSave?.visitedMap ?? {}
  );
  const [audioTriggeredMap, setAudioTriggeredMap] = useState<Record<string, boolean>>(
    initialSave?.audioTriggeredMap ?? {}
  );
  const [safeWhisperMap, setSafeWhisperMap] = useState<Record<string, boolean>>(
    initialSave?.safeWhisperMap ?? {}
  );
  const [earphoneSavedMap, setEarphoneSavedMap] = useState<Record<string, boolean>>(
    initialSave?.earphoneSavedMap ?? {}
  );
  const [hasSavedRun, setHasSavedRun] = useState<boolean>(Boolean(initialSave));

  const [speakerVolume, setSpeakerVolume] = useState(85);
  const [earphoneOn, setEarphoneOn] = useState(false);

  // FNAF Night-Shift & Horror Intel States
  const [lampOn, setLampOn] = useState(true);
  const [powerPct, setPowerPct] = useState(initialSave?.powerPct ?? 100);
  const [leftDoorClosed, setLeftDoorClosed] = useState(false);
  const [rightDoorClosed, setRightDoorClosed] = useState(false);
  const [leftLightOn, setLeftLightOn] = useState(false);
  const [rightLightOn, setRightLightOn] = useState(false);
  const [cctvOpen, setCctvOpen] = useState(false);
  const [activeCam, setActiveCam] = useState<CctvCameraId>("cam1");

  const [intelStage, setIntelStage] = useState<"none" | "far" | "near" | "door">("none");
  const [intelSide, setIntelSide] = useState<"left" | "right">("left");
  const [intelCam, setIntelCam] = useState<CctvCameraId | null>(null);
  const [intelDoorTimer, setIntelDoorTimer] = useState(0);
  const [intelHoldBlockedSec, setIntelHoldBlockedSec] = useState(0);
  const [kidnapReason, setKidnapReason] = useState<string>("");

  const [activeThreat, setActiveThreat] = useState<{
    kind: "scam-call" | "prank-bomb";
    title: string;
    actionLabel: string;
    secondsLeft: number;
  } | null>(null);

  const muted = settings.muted;

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  // Ambient suspense drone while inside Night Shift game
  useEffect(() => {
    const active = screen === "game" && !showReport && settings.ambienceEnabled;
    const danger =
      intelStage === "door" ? 1 : intelStage === "near" ? 0.72 : activeThreat ? 0.65 : 0.25;
    setHorrorAmbience(active, muted, danger);
    return () => {
      if (screen !== "game") {
        setHorrorAmbience(false, true);
      }
    };
  }, [screen, showReport, settings.ambienceEnabled, muted, intelStage, activeThreat]);

  // Persist current shuffled run whenever playing
  useEffect(() => {
    if (screen !== "game") return;
    try {
      const payload: SavedState = {
        deckOrder,
        activeDeckPos,
        powerPct,
        results,
        visitedMap,
        audioTriggeredMap,
        safeWhisperMap,
        earphoneSavedMap,
        guideDismissed: !showGuide,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      setHasSavedRun(true);
    } catch {
      // ignore quota errors
    }
  }, [
    screen,
    deckOrder,
    activeDeckPos,
    powerPct,
    results,
    visitedMap,
    audioTriggeredMap,
    safeWhisperMap,
    earphoneSavedMap,
    showGuide,
  ]);

  const activeCase = useMemo(() => {
    const id = deckOrder[activeDeckPos];
    return CASES.find((c) => c.id === id) ?? CASES[0];
  }, [deckOrder, activeDeckPos]);

  const stats = useMemo(() => computeRunStats(CASES, results), [results]);
  const currentResult = results[activeCase.id] ?? null;
  const visitedStations = visitedMap[activeCase.id] ?? [];
  const currentAudioTriggered = Boolean(audioTriggeredMap[activeCase.id]);
  const currentSafeWhispered = Boolean(safeWhisperMap[activeCase.id]);
  const currentEarphoneSaved = Boolean(earphoneSavedMap[activeCase.id]);

  const requiredDone = hasCompletedRequiredStations(activeCase, visitedStations);
  const missingStations = activeCase.requiredStations.filter(
    (s) => !visitedStations.includes(s)
  );
  const isDualLocked = activeCase.requiredStations.length > 1 && !requiredDone;

  const fnafUsageBars =
    1 +
    (lampOn ? 1 : 0) +
    (leftDoorClosed ? 1 : 0) +
    (rightDoorClosed ? 1 : 0) +
    (cctvOpen ? 1 : 0) +
    (leftLightOn || rightLightOn ? 1 : 0);

  const shiftHourNum = Math.min(6, Math.floor((stats.completedCount / CASES.length) * 6));
  const shiftClockText = shiftHourNum === 0 ? "12:00 AM" : `0${shiftHourNum}:00 AM`;
  const powerBrownout = settings.horrorMode && powerPct <= 10;

  const resetShiftThreats = () => {
    setIntelStage("none");
    setIntelCam(null);
    setIntelDoorTimer(0);
    setIntelHoldBlockedSec(0);
    setActiveThreat(null);
    setLeftDoorClosed(false);
    setRightDoorClosed(false);
    setLeftLightOn(false);
    setRightLightOn(false);
    setCctvOpen(false);
  };

  const handleNewGame = () => {
    playBootRelay(muted);
    const shuffled = shuffleCaseIds(CASES);
    setDeckOrder(shuffled);
    setActiveDeckPos(0);
    setResults({});
    setVisitedMap({});
    setAudioTriggeredMap({});
    setSafeWhisperMap({});
    setEarphoneSavedMap({});
    setSpeakerVolume(85);
    setEarphoneOn(false);
    setLampOn(true);
    setPowerPct(100);
    setShowReport(false);
    setCameraMode("overview");
    resetShiftThreats();
    setScreen("boot");
  };

  const handleContinueGame = () => {
    playBootRelay(muted);
    setShowReport(false);
    setCameraMode("overview");
    resetShiftThreats();
    setScreen("boot");
  };

  const handleClearSave = () => {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    setHasSavedRun(false);
  };

  const moveCameraTo = (mode: DeskCameraMode) => {
    if (mode !== cameraMode) {
      playChairSlide(muted);
      setCameraMode(mode);
    }
    if (mode !== "overview") {
      setVisitedMap((prev) => {
        const list = prev[activeCase.id] ?? [];
        if (list.includes(mode)) return prev;
        return { ...prev, [activeCase.id]: [...list, mode] };
      });
    }
  };

  const handleToggleLeftDoor = () => {
    if (powerBrownout && !leftDoorClosed) return;
    setLeftDoorClosed((v) => {
      playDoorSlam(muted, !v);
      return !v;
    });
  };

  const handleToggleRightDoor = () => {
    if (powerBrownout && !rightDoorClosed) return;
    setRightDoorClosed((v) => {
      playDoorSlam(muted, !v);
      return !v;
    });
  };

  const handleToggleLeftLight = () => {
    if (powerBrownout) return;
    playFlashlightClick(muted);
    setLeftLightOn((v) => !v);
    setRightLightOn(false);
  };

  const handleToggleRightLight = () => {
    if (powerBrownout) return;
    playFlashlightClick(muted);
    setRightLightOn((v) => !v);
    setLeftLightOn(false);
  };

  const handleToggleCctv = () => {
    playCctvBlip(muted);
    setCctvOpen((v) => !v);
  };

  const handleVolumeChange = (val: number) => {
    setSpeakerVolume(val);
    playDialTick(muted);
  };

  const handleToggleEarphone = (on: boolean) => {
    setEarphoneOn(on);
    playDialTick(muted);
  };

  const handleTriggerAudioTrap = () => {
    if (currentAudioTriggered || currentSafeWhispered) return;
    const outcome = evaluateStickerTap(speakerVolume, earphoneOn);

    if (outcome.isOverload) {
      setAudioTriggeredMap((prev) => ({ ...prev, [activeCase.id]: true }));
      playStickerPrankBlast(muted, speakerVolume, "beaver");
      // Loud 100dB beaver scream can attract Intel faster!
      if (settings.horrorMode && intelStage === "none") {
        setIntelStage("near");
        const side = Math.random() > 0.5 ? "left" : "right";
        setIntelSide(side);
        setIntelCam(side === "left" ? "cam1" : "cam2");
        playIntelFootsteps(muted);
      }
      if (cameraMode !== "audio") {
        moveCameraTo("audio");
      }
    } else {
      setSafeWhisperMap((prev) => ({ ...prev, [activeCase.id]: true }));
      if (outcome.reason === "earphone") {
        setEarphoneSavedMap((prev) => ({ ...prev, [activeCase.id]: true }));
      }
      playStickerPrankBlast(
        muted,
        outcome.reason === "earphone" ? 18 : Math.max(10, speakerVolume),
        "beaver"
      );
      if (cameraMode !== "audio") {
        moveCameraTo("audio");
      }
    }
  };

  const handleDefendThreat = () => {
    if (!activeThreat) return;
    playChatPop(muted);
    setActiveThreat(null);
    setPowerPct((p) => Math.min(100, p + 4));
  };

  const handleStampVerdict = (verdict: VerdictType) => {
    if (currentResult || isDualLocked) return;
    playStampThud(muted);
    const res = evaluateVerdict(
      activeCase,
      verdict,
      visitedStations,
      currentAudioTriggered,
      currentSafeWhispered,
      currentEarphoneSaved
    );
    setResults((prev) => ({ ...prev, [activeCase.id]: res }));
    if (res.isCorrect) {
      setPowerPct((p) => Math.min(100, Math.round(p + 15)));
      setTimeout(() => playSafeChime(muted), 120);
    }
    setActiveThreat(null);
  };

  const handleNextCase = () => {
    const nextIdx = deckOrder.findIndex((id, idx) => idx > activeDeckPos && !results[id]);
    const targetIdx =
      nextIdx !== -1 ? nextIdx : deckOrder.findIndex((id) => !results[id]);

    if (targetIdx !== -1) {
      setActiveDeckPos(targetIdx);
      setSpeakerVolume(85);
      setEarphoneOn(false);
      setLeftLightOn(false);
      setRightLightOn(false);
      setCctvOpen(false);
      setActiveThreat(null);
      const nextCase = CASES.find((c) => c.id === deckOrder[targetIdx]) ?? CASES[0];
      const firstSt = nextCase.requiredStations[0] ?? "hp";
      playChairSlide(muted);
      setCameraMode(firstSt);
      setVisitedMap((prev) => {
        const list = prev[nextCase.id] ?? [];
        if (list.includes(firstSt)) return prev;
        return { ...prev, [nextCase.id]: [...list, firstSt] };
      });
      return;
    }
    setShowReport(true);
  };

  // FNAF Power Drain & Brownout auto-unlock
  useEffect(() => {
    if (screen !== "game" || !settings.horrorMode || showReport) return;
    const timer = window.setInterval(() => {
      setPowerPct((prev) => {
        const next = Math.max(0, Number((prev - fnafUsageBars * 0.42).toFixed(1)));
        if (next <= 10) {
          setLeftDoorClosed(false);
          setRightDoorClosed(false);
          setLeftLightOn(false);
          setRightLightOn(false);
          setLampOn(false);
        }
        return next;
      });
    }, 2200);
    return () => window.clearInterval(timer);
  }, [screen, settings.horrorMode, showReport, fnafUsageBars]);

  // Horror Intel Stalker Progression & Kidnapping Check
  useEffect(() => {
    if (screen !== "game" || !settings.horrorMode || showReport || currentResult) return;

    if (intelStage === "none") {
      const delayMs =
        activeCase.intelRisk === "high"
          ? 9000
          : activeCase.intelRisk === "medium"
            ? 16000
            : 26000;
      const t = window.setTimeout(() => {
        const side: "left" | "right" = Math.random() > 0.5 ? "left" : "right";
        setIntelSide(side);
        setIntelStage("far");
        setIntelCam(Math.random() > 0.5 ? "cam3" : "cam4");
      }, delayMs);
      return () => window.clearTimeout(t);
    }

    if (intelStage === "far") {
      const t = window.setTimeout(() => {
        playIntelFootsteps(muted);
        setIntelStage("near");
        setIntelCam(intelSide === "left" ? "cam1" : "cam2");
      }, 6500);
      return () => window.clearTimeout(t);
    }

    if (intelStage === "near") {
      const t = window.setTimeout(() => {
        playIntelFootsteps(muted);
        playThreatBeep(muted);
        setIntelStage("door");
        setIntelCam(intelSide === "left" ? "cam1" : "cam2");
        setIntelDoorTimer(12);
        setIntelHoldBlockedSec(0);
      }, 6000);
      return () => window.clearTimeout(t);
    }

    if (intelStage === "door") {
      const tick = window.setTimeout(() => {
        const protectedByDoor =
          (intelSide === "left" && leftDoorClosed) ||
          (intelSide === "right" && rightDoorClosed);

        if (protectedByDoor) {
          if (intelHoldBlockedSec + 1 >= 3) {
            playDoorSlam(muted, true);
            setIntelStage("none");
            setIntelCam(null);
            setIntelDoorTimer(0);
            setIntelHoldBlockedSec(0);
          } else {
            setIntelHoldBlockedSec((s) => s + 1);
          }
          return;
        }

        if (intelDoorTimer <= 1) {
          // Stealth escape check: if room lamp is OFF and audio is quiet, slight chance Intel leaves
          if (!lampOn && speakerVolume <= 20 && Math.random() < 0.45) {
            setIntelStage("none");
            setIntelCam(null);
            setIntelDoorTimer(0);
            return;
          }
          // KIDNAPPED BY INTEL!
          playIntelJumpscare(muted);
          setHorrorAmbience(false, true);
          setKidnapReason(
            `Oknum Intel menyusup lewat ${intelSide === "left" ? "Pintu Kiri [Q]" : "Pintu Kanan [E]"} yang terbuka saat kamu menangani ${activeCase.caseNumber}!`
          );
          setScreen("kidnapped");
        } else {
          setIntelDoorTimer((s) => s - 1);
        }
      }, 1000);
      return () => window.clearTimeout(tick);
    }
  }, [
    screen,
    settings.horrorMode,
    showReport,
    currentResult,
    intelStage,
    intelSide,
    intelDoorTimer,
    intelHoldBlockedSec,
    leftDoorClosed,
    rightDoorClosed,
    lampOn,
    speakerVolume,
    activeCase,
    muted,
  ]);

  // Active Chat Threat Raid Timer
  useEffect(() => {
    if (screen !== "game" || !settings.horrorMode || showReport || currentResult) return;
    if (activeThreat) {
      const tick = window.setTimeout(() => {
        if (activeThreat.secondsLeft <= 1) {
          if (activeThreat.kind === "prank-bomb" && !earphoneOn && speakerVolume > 20) {
            playStickerPrankBlast(muted, speakerVolume, "beaver");
            setAudioTriggeredMap((prev) => ({ ...prev, [activeCase.id]: true }));
          } else {
            playThreatBeep(muted);
            setPowerPct((p) => Math.max(0, Math.round(p - 10)));
          }
          setActiveThreat(null);
        } else {
          setActiveThreat((prev) =>
            prev ? { ...prev, secondsLeft: prev.secondsLeft - 1 } : null
          );
        }
      }, 1000);
      return () => window.clearTimeout(tick);
    }

    const spawnTimer = window.setTimeout(() => {
      const isPrank = activeCase.correctVerdict === "teman-iseng";
      playThreatBeep(muted);
      setActiveThreat({
        kind: isPrank ? "prank-bomb" : "scam-call",
        title: isPrank
          ? `SERANGAN STIKER BERANG-BERANG (${activeCase.senderName})`
          : `PANGGILAN SPOOF / PANIK (${activeCase.senderName})`,
        actionLabel: isPrank ? "BUNGKAM STIKER [B]" : "TOLAK & BLOKIR [B]",
        secondsLeft: 14,
      });
    }, 24000);

    return () => window.clearTimeout(spawnTimer);
  }, [
    screen,
    settings.horrorMode,
    showReport,
    currentResult,
    activeThreat,
    activeCase,
    earphoneOn,
    speakerVolume,
    muted,
  ]);

  // Keyboard shortcuts during active gameplay
  useEffect(() => {
    if (screen !== "game" || showReport) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (cctvOpen) setCctvOpen(false);
        else moveCameraTo("overview");
      } else if (e.key === "0") {
        moveCameraTo("overview");
      } else if (e.key === "1") {
        moveCameraTo("file");
      } else if (e.key === "2") {
        moveCameraTo("hp");
      } else if (e.key === "3") {
        moveCameraTo("link");
      } else if (e.key === "4") {
        moveCameraTo("audio");
      } else if (e.key === "c" || e.key === "C") {
        handleToggleCctv();
      } else if (e.key === "q" || e.key === "Q") {
        handleToggleLeftDoor();
      } else if (e.key === "e" || e.key === "E") {
        handleToggleRightDoor();
      } else if (e.key === "f" || e.key === "F") {
        handleToggleLeftLight();
      } else if (e.key === "g" || e.key === "G") {
        handleToggleRightLight();
      } else if (e.key === "h" || e.key === "H") {
        setEarphoneOn((prev) => !prev);
      } else if (e.key === "l" || e.key === "L") {
        playFlashlightClick(muted);
        setLampOn((prev) => !prev);
      } else if ((e.key === "b" || e.key === "B") && activeThreat) {
        handleDefendThreat();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (screen === "menu") {
    return (
      <div className="workspace-app dark-shell">
        {settings.filmGrain && (
          <Noise fixed opacity={0.06} fps={0} blendMode="overlay" contrast={0.45} zIndex={1} />
        )}
        <MainMenu
          hasSavedRun={hasSavedRun}
          savedProgressText={`Selesai ${stats.completedCount}/${CASES.length} · Daya ${Math.round(powerPct)}% · ${shiftClockText}`}
          settings={settings}
          onUpdateSettings={setSettings}
          onNewGame={handleNewGame}
          onContinue={handleContinueGame}
          onExit={() => {
            setHorrorAmbience(false, true);
            setScreen("exit");
          }}
          onClearSave={handleClearSave}
        />
      </div>
    );
  }

  if (screen === "boot") {
    return (
      <div className="workspace-app dark-shell">
        <BootSequence onComplete={() => setScreen("game")} />
      </div>
    );
  }

  if (screen === "exit") {
    return (
      <div className="workspace-app dark-shell">
        <div className="exit-screen" role="main">
          <img
            className="exit-logo"
            src={`${BASE_URL}logo-tahantipu.svg`}
            alt="Logo TahanTipu 2027"
          />
          <h1>KONEKSI POS JAGA DIPUTUSKAN</h1>
          <p>
            Terima kasih telah bertugas di Pos Forensik Siber TahanTipu 2027. Data progres shiftmu
            tetap aman tersimpan di browser.
          </p>
          <button
            type="button"
            className="boot-enter-btn"
            onClick={() => setScreen("menu")}
          >
            KEMBALI KE MENU UTAMA ▸
          </button>
        </div>
      </div>
    );
  }

  if (screen === "kidnapped") {
    return (
      <div className="workspace-app dark-shell">
        <div className="kidnap-jumpscare-screen" role="alertdialog" aria-modal="true">
          <div className="kidnap-glitch-bg" aria-hidden="true" />
          <div className="kidnap-card">
            <div className="kidnap-head-row">
              <img
                src={`${BASE_URL}intel/intel-blurred.jpg`}
                alt="Sosok Intel Wajah Diblur"
                className="kidnap-intel-photo"
              />
              <div>
                <span className="kidnap-badge">● CAM 00 // SINKRONISASI TERPUTUS</span>
                <h1 className="kidnap-title">
                  <GlitchText mode="rgb" intensity={0.85} speed={0.8} color="#EF4444">
                    KAMU DICULIK INTEL!!
                  </GlitchText>
                </h1>
              </div>
            </div>
            <p className="kidnap-reason">{kidnapReason}</p>
            <div className="kidnap-tips">
              <strong>PANDUAN BERTAHAN FNAF:</strong>
              <ul>
                <li>Pantau <b>CCTV [C]</b> atau nyalakan <b>Senter [F]/[G]</b> saat mendengar langkah kaki.</li>
                <li>Segera <b>Kunci Pintu Kiri [Q]</b> atau <b>Pintu Kanan [E]</b> bila Intel berdiri di depan pintu!</li>
                <li>Matikan <b>Lampu [L]</b> dan jaga volume stiker <b>&le; 20%</b> agar tidak mencolok.</li>
              </ul>
            </div>
            <div className="kidnap-actions">
              <button type="button" className="boot-enter-btn" onClick={handleNewGame}>
                ULANGI SHIFT ACAK BARU ▸
              </button>
              <button
                type="button"
                className="settings-back-btn"
                onClick={() => setScreen("menu")}
              >
                KE MENU UTAMA
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const liveTriggeredExtra = currentAudioTriggered && !currentResult ? 35 : 0;
  const liveHargaDiri = Math.max(0, stats.hargaDiri - liveTriggeredExtra);
  const intelAtDoor = intelStage === "door";
  const isImmersiveOverview = !showReport && cameraMode === "overview";

  return (
    <div className={`workspace-app ${isImmersiveOverview ? "is-immersive-fnaf" : ""}`}>
      {settings.filmGrain && (
        <Noise fixed opacity={0.055} fps={0} blendMode="multiply" contrast={0.45} zIndex={1} />
      )}

      {cctvOpen && (
        <CctvOverlay
          activeCam={activeCam}
          intelCam={intelCam}
          intelStage={intelStage}
          leftDoorClosed={leftDoorClosed}
          rightDoorClosed={rightDoorClosed}
          onSelectCam={(cam) => {
            playCctvBlip(muted);
            setActiveCam(cam);
          }}
          onToggleLeftDoor={handleToggleLeftDoor}
          onToggleRightDoor={handleToggleRightDoor}
          onClose={() => setCctvOpen(false)}
        />
      )}

      <header className="hud-header">
        <div className="hud-left">
          <div className="hud-brand-pill">
            <img
              className="hud-logo-svg"
              src={`${BASE_URL}logo-tahantipu.svg`}
              alt="Logo TahanTipu 2027"
            />
            <span className="hud-logo">TAHANTIPU 2027</span>
            <span className="case-shuffle-pill" title="Berkas masuk diacak secara otomatis">
              BERKAS ACAK #{activeDeckPos + 1}/{CASES.length} · {activeCase.senderRole ?? "Umum"}
            </span>
          </div>
        </div>

        {!showReport && (
          <nav className="seat-switcher" aria-label="Pindah Stasiun Meja Kerja">
            <button
              type="button"
              className={`seat-btn ${cameraMode === "overview" ? "active" : ""}`}
              onClick={() => moveCameraTo("overview")}
            >
              [0] Meja
            </button>
            {(["file", "hp", "link", "audio"] as StationId[]).map((st, idx) => {
              const req = activeCase.requiredStations.includes(st);
              const done = visitedStations.includes(st);
              return (
                <button
                  key={st}
                  type="button"
                  className={`seat-btn ${cameraMode === st ? "active" : ""} ${req ? "is-req" : ""} ${done ? "is-done" : ""}`}
                  onClick={() => moveCameraTo(st)}
                >
                  [{idx + 1}] {STATION_META[st].short}
                  {req && !done && <span className="req-dot" title="Wajib diperiksa" />}
                  {done && (
                    <span className="done-check" aria-label="Sudah diperiksa">
                      <CheckIcon size={12} />
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}

        <div className="hud-right">
          {!showReport && (
            <div className="hud-stat hud-clock-badge" aria-label="Waktu Shift Malam">
              <span className="hud-stat-lbl">SHIFT NIGHT</span>
              <strong className="hud-clock-time">{shiftClockText}</strong>
            </div>
          )}
          <div className="hud-stat">
            <span className="hud-stat-lbl">SELESAI</span>
            <strong className="hud-counter">
              <Counter
                value={stats.completedCount}
                fontSize={15}
                fontWeight={700}
                textColor={isImmersiveOverview ? "#FAF7F2" : "#161616"}
                padding={0}
                gap={1}
              />
              <span>/{CASES.length}</span>
            </strong>
          </div>
          <div className="hud-stat">
            <span className="hud-stat-lbl">HARGA DIRI</span>
            <strong className="hud-counter">
              <Counter
                value={liveHargaDiri}
                fontSize={15}
                fontWeight={700}
                textColor={liveHargaDiri < 70 ? "#F87171" : "#4ADE80"}
                padding={0}
                gap={1}
              />
              <span>%</span>
            </strong>
          </div>
          <div className="hud-sfx-box">
            <span className="hud-stat-lbl">SFX</span>
            <SquishSwitch
              checked={!muted}
              onChange={(on) => setSettings((s) => ({ ...s, muted: !on }))}
              trackColor="#475569"
              trackOnColor="#1E8E54"
              width={44}
              height={22}
              ariaLabel="Aktifkan efek suara"
            />
          </div>
          <button
            type="button"
            className="hud-help-btn"
            onClick={() => setScreen("menu")}
            aria-label="Menu Utama"
            title="Menu Utama & Settings"
          >
            <MenuIcon size={16} />
          </button>
          <button
            type="button"
            className="hud-report-btn"
            onClick={() => setShowReport((r) => !r)}
          >
            {showReport ? "KE MEJA" : "RAPOR"}
          </button>
        </div>
      </header>

      {showReport ? (
        <main className="report-stage">
          <ReportCard
            stats={stats}
            onRestart={handleNewGame}
            onBackToDesk={() => setShowReport(false)}
          />
        </main>
      ) : (
        <main className={`workspace-stage ${cameraMode === "overview" ? "mode-overview" : "mode-zoomed"}`}>
          <div className="illustrated-desk-layer">
            <DeskScene3D
              activeCase={activeCase}
              cameraMode={cameraMode}
              requiredStations={activeCase.requiredStations}
              visitedStations={visitedStations}
              audioTriggered={currentAudioTriggered}
              speakerVolume={speakerVolume}
              earphoneOn={earphoneOn}
              lampOn={lampOn}
              threatActive={Boolean(activeThreat) || intelAtDoor}
              powerBrownout={powerBrownout}
              shiftClockText={shiftClockText}
              leftDoorClosed={leftDoorClosed}
              rightDoorClosed={rightDoorClosed}
              leftLightOn={leftLightOn}
              rightLightOn={rightLightOn}
              intelAtLeftDoor={intelAtDoor && intelSide === "left"}
              intelAtRightDoor={intelAtDoor && intelSide === "right"}
              onSelectStation={(st) => moveCameraTo(st)}
              onToggleLeftDoor={handleToggleLeftDoor}
              onToggleRightDoor={handleToggleRightDoor}
              onToggleLeftLight={handleToggleLeftLight}
              onToggleRightLight={handleToggleRightLight}
            />

            {cameraMode === "overview" && showGuide && (
              <div className="onboarding-banner" role="region" aria-label="Panduan Cepat Shift Malam">
                <div className="onboarding-steps">
                  <strong>PROTOKOL SHIFT 2027:</strong>
                  <span>① Arahkan kursor kiri/kanan untuk melihat Pintu &amp; klik <b>DOOR / LIGHT</b> di dinding</span>
                  <span>② Kecilkan <b>Vol &le;20%</b> sebelum tap stiker berang-berang</span>
                  <span>③ Pantau <b>CCTV [C]</b> &amp; kunci <b>Pintu [Q/E]</b> jika Intel datang!</span>
                </div>
                <button
                  type="button"
                  className="onboarding-close"
                  onClick={() => setShowGuide(false)}
                >
                  <span>SIAP BERTUGAS</span>
                  <CheckIcon size={13} />
                </button>
              </div>
            )}

            {cameraMode === "overview" && (
              <div className="overview-sticker-prop" title="Kelupas stiker di meja kerja!">
                <StickerPeel
                  imageSrc={`${BASE_URL}stickers/awas-stiker.svg`}
                  width={120}
                  finish="matte"
                  peelBackHoverPct={28}
                  draggable={false}
                  rotate={-3}
                />
              </div>
            )}
          </div>

          {/* FNAF Security HUD Dock (Bottom-Left Power/Doors + Alert + Brief + Wide Bottom-Center CCTV Flip Bar) */}
          <div className="fnaf-hud-strip" role="region" aria-label="Panel Kontrol Keamanan FNAF">
            <div className="fnaf-strip-left">
              <div className={`fnaf-chip ${powerBrownout ? "is-low" : ""}`}>
                <span className="fnaf-lbl">DAYA POS</span>
                <strong>{Math.round(powerPct)}%</strong>
                <span className="fnaf-usage" aria-label={`Pemakaian daya ${fnafUsageBars} bar`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <i key={i} className={i < fnafUsageBars ? "on" : ""} />
                  ))}
                </span>
              </div>
            </div>

            {intelAtDoor ? (
              <div className="fnaf-threat-inline intel-danger" role="alert">
                <EyeIcon size={15} />
                <span>
                  <GlitchText mode="rgb" intensity={0.7} speed={0.85} color="#FECACA">
                    {`SOSOK INTEL DI ${intelSide === "left" ? "PINTU KIRI [Q]" : "PINTU KANAN [E]"}!`}
                  </GlitchText>{" "}
                  ({intelDoorTimer}d)
                </span>
                <button
                  type="button"
                  className="fnaf-defend-btn"
                  onClick={intelSide === "left" ? handleToggleLeftDoor : handleToggleRightDoor}
                >
                  {(intelSide === "left" && leftDoorClosed) ||
                  (intelSide === "right" && rightDoorClosed)
                    ? "PINTU TERKUNCI ✓"
                    : `KUNCI PINTU ${intelSide === "left" ? "[Q]" : "[E]"}!`}
                </button>
              </div>
            ) : (
              activeThreat && (
                <div className="fnaf-threat-inline" role="alert">
                  <AlertIcon size={15} />
                  <span>
                    <strong>{activeThreat.title}</strong> ({activeThreat.secondsLeft}d)
                  </span>
                  <button type="button" className="fnaf-defend-btn" onClick={handleDefendThreat}>
                    {activeThreat.actionLabel}
                  </button>
                </div>
              )
            )}

            <div className="fnaf-strip-right">
              <button
                type="button"
                className={`fnaf-toggle-btn ${leftDoorClosed ? "door-locked" : ""}`}
                onClick={handleToggleLeftDoor}
                title="Kunci / Buka Pintu Kiri [Q]"
              >
                {leftDoorClosed ? <LockIcon size={14} /> : <UnlockIcon size={14} />}
                <span>KIRI [Q]</span>
              </button>
              <button
                type="button"
                className={`fnaf-toggle-btn ${leftLightOn ? "on" : ""}`}
                onClick={handleToggleLeftLight}
                title="Senter Lorong Kiri [F]"
              >
                <FlashlightIcon size={14} />
                <span>[F]</span>
              </button>
              <button
                type="button"
                className={`fnaf-toggle-btn cctv-btn ${cctvOpen ? "on" : ""}`}
                onClick={handleToggleCctv}
                title="Buka / Tutup Monitor CCTV [C]"
              >
                <CctvIcon size={15} />
                <span>PANTAU CCTV [C]</span>
              </button>
              <button
                type="button"
                className={`fnaf-toggle-btn ${rightLightOn ? "on" : ""}`}
                onClick={handleToggleRightLight}
                title="Senter Lorong Kanan [G]"
              >
                <FlashlightIcon size={14} />
                <span>[G]</span>
              </button>
              <button
                type="button"
                className={`fnaf-toggle-btn ${rightDoorClosed ? "door-locked" : ""}`}
                onClick={handleToggleRightDoor}
                title="Kunci / Buka Pintu Kanan [E]"
              >
                {rightDoorClosed ? <LockIcon size={14} /> : <UnlockIcon size={14} />}
                <span>KANAN [E]</span>
              </button>
              <button
                type="button"
                className={`fnaf-toggle-btn ${lampOn ? "on" : ""}`}
                onClick={() => {
                  playFlashlightClick(muted);
                  setLampOn((v) => !v);
                }}
                title="Nyalakan / Matikan Lampu Ruangan [L]"
              >
                {lampOn ? <LampOnIcon size={14} /> : <LampOffIcon size={14} />}
                <span>[L]</span>
              </button>
            </div>
          </div>

          {cameraMode === "overview" && (
            <section className="overview-brief-bar" aria-label="Ringkasan Kasus Aktif">
              <div className="brief-left">
                <div className="brief-tags">
                  <span className="case-num-pill">BERKAS #{activeDeckPos + 1}</span>
                  <span className={`risk-tag tag-${activeCase.tagTone}`}>{activeCase.shortTag}</span>
                  {activeCase.senderRole && (
                    <span className="role-chip-pill">ROLE: {activeCase.senderRole}</span>
                  )}
                  <span className="req-summary">
                    Wajib:{" "}
                    {activeCase.requiredStations
                      .map((s) => `${STATION_META[s].num} ${STATION_META[s].short}`)
                      .join(" + ")}
                  </span>
                </div>
                <h2>{activeCase.title}</h2>
                <p>{activeCase.summary}</p>
              </div>
              <div className="brief-actions">
                <button
                  type="button"
                  className="btn-primary-desk"
                  onClick={() => moveCameraTo(activeCase.requiredStations[0])}
                >
                  PERIKSA STASIUN {STATION_META[activeCase.requiredStations[0]].num} →
                </button>
              </div>
            </section>
          )}

          {cameraMode !== "overview" && (
            <section className="station-overlay-grid" aria-label={`Meja Kerja ${STATION_META[cameraMode].full}`}>
              <div className="station-left-col">
                <div className="station-top-nav">
                  <button
                    type="button"
                    className="zoom-out-btn"
                    onClick={() => moveCameraTo("overview")}
                  >
                    ← MUNDUR KE MEJA UTUH [0]
                  </button>
                  <div className="required-pills-bar">
                    <span>Checklist Berkas #{activeDeckPos + 1}:</span>
                    {activeCase.requiredStations.map((st) => {
                      const done = visitedStations.includes(st);
                      return (
                        <button
                          key={st}
                          type="button"
                          className={`req-chip ${done ? "done" : ""} ${cameraMode === st ? "current" : ""}`}
                          onClick={() => moveCameraTo(st)}
                        >
                          {done ? "✓" : "○"} {STATION_META[st].num} {STATION_META[st].short}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {cameraMode === "file" && (
                  <StationFileLab item={activeCase} onJumpStation={(st) => moveCameraTo(st)} />
                )}
                {cameraMode === "hp" && (
                  <StationPhone
                    item={activeCase}
                    muted={muted}
                    stampedVerdict={currentResult?.chosenVerdict ?? null}
                    audioTriggered={currentAudioTriggered}
                    safeWhispered={currentSafeWhispered}
                    earphoneSaved={currentEarphoneSaved}
                    onTriggerAudioTrap={handleTriggerAudioTrap}
                    onJumpStation={(st) => moveCameraTo(st)}
                    onDefendAlert={handleDefendThreat}
                  />
                )}
                {cameraMode === "link" && (
                  <StationLinkQris item={activeCase} onJumpStation={(st) => moveCameraTo(st)} />
                )}
                {cameraMode === "audio" && (
                  <StationAudioDeck
                    item={activeCase}
                    hargaDiri={liveHargaDiri}
                    speakerVolume={speakerVolume}
                    earphoneOn={earphoneOn}
                    audioTriggered={currentAudioTriggered}
                    safeWhispered={currentSafeWhispered}
                    earphoneSaved={currentEarphoneSaved}
                    onVolumeChange={handleVolumeChange}
                    onToggleEarphone={handleToggleEarphone}
                    onTriggerAudioTrap={handleTriggerAudioTrap}
                    onJumpStation={(st) => moveCameraTo(st)}
                  />
                )}
              </div>

              <aside className="station-verdict-col">
                <div className="case-brief-mini">
                  <div className="drawer-card-head">
                    <span className="case-num-pill">BERKAS ACAK #{activeDeckPos + 1}</span>
                    <span className={`risk-tag tag-${activeCase.tagTone}`}>{activeCase.shortTag}</span>
                  </div>
                  <h3>{activeCase.title}</h3>
                  <p>{activeCase.summary}</p>
                </div>

                {!currentResult ? (
                  <>
                    <div className="clues-sticky">
                      <h4>JEJAK PEMERIKSAAN:</h4>
                      <ul>
                        {activeCase.clues.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="stamp-dock">
                      {isDualLocked ? (
                        <div className="dual-gate-box">
                          <span>
                            <strong>METODE GANDA TERKUNCI:</strong> Periksa stasiun wajib yang tersisa sebelum membanting stempel:
                          </span>
                          <div className="station-jump-row">
                            {missingStations.map((st) => (
                              <button
                                key={st}
                                type="button"
                                className="jump-btn"
                                onClick={() => moveCameraTo(st)}
                              >
                                CEK {STATION_META[st].num} {STATION_META[st].short.toUpperCase()} →
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="stamp-status-note">
                          ✓ Pemeriksaan lengkap! Pilih stempel keputusanmu:
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={isDualLocked}
                        className="stamp-btn stamp-btn-red"
                        onClick={() => handleStampVerdict("penipu")}
                      >
                        {activeCase.verdictLabels?.penipu ?? "BLOKIR PENIPU!"}
                      </button>
                      <button
                        type="button"
                        disabled={isDualLocked}
                        className="stamp-btn stamp-btn-orange"
                        onClick={() => handleStampVerdict("teman-iseng")}
                      >
                        {activeCase.verdictLabels?.["teman-iseng"] ?? "TEMAN ISENG! (PRANK)"}
                      </button>
                      <button
                        type="button"
                        disabled={isDualLocked}
                        className="stamp-btn stamp-btn-green"
                        onClick={() => handleStampVerdict("aman")}
                      >
                        {activeCase.verdictLabels?.aman ?? "AMAN / LANJUT"}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="lesson-card" role="status">
                    <div className={`lesson-verdict ${currentResult.isCorrect ? "ok" : "bad"}`}>
                      {currentResult.isCorrect
                        ? "TEPAT! ANALISIS FORENSIK BENAR"
                        : `KURANG TEPAT · SEHARUSNYA: ${activeCase.verdictLabels?.[activeCase.correctVerdict] ?? activeCase.correctVerdict.toUpperCase()}`}
                    </div>
                    <h4>{activeCase.lessonTitle}</h4>
                    <ul>
                      {activeCase.lessonPoints.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                    <div className="lesson-tip">{activeCase.tip2027}</div>
                    <button type="button" className="next-case-btn" onClick={handleNextCase}>
                      {stats.completedCount === stats.totalCases
                        ? `LIHAT RAPOR ${stats.totalCases} KASUS →`
                        : "BERKAS ACAK BERIKUTNYA →"}
                    </button>
                  </div>
                )}
              </aside>
            </section>
          )}
        </main>
      )}
    </div>
  );
};

export default App;
