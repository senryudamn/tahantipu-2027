import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CASES } from "./data/cases";
import type {
  CaseItem,
  CaseResult,
  CctvCameraId,
  DeskCameraMode,
  DifficultyLevel,
  GameSettings,
  ScreenRoute,
  StationId,
  VerdictType,
} from "./types";
import {
  DIFFICULTY_PRESETS,
  computeRunStats,
  evaluateStickerTap,
  evaluateVerdict,
  hasCompletedRequiredStations,
  shuffleCaseIds,
  stepBreakerLoading,
  stepStationLoading,
} from "./utils/engine";
import { loadCustomCases, saveCustomCases } from "./utils/customCases";
import {
  playBootRelay,
  playBreakerClack,
  playCctvBlip,
  playChairSlide,
  playDialTick,
  playDoorSlam,
  playFlashlightClick,
  playIntelFootsteps,
  playIntelJumpscare,
  playPosterHonk,
  playPowerDown,
  playSafeChime,
  playScanComplete,
  playStampThud,
  playStickerPrankBlast,
  playWindowScare,
  setHorrorAmbience,
} from "./utils/audio";
import { MainMenu } from "./components/MainMenu";
import { BootSequence } from "./components/BootSequence";
import { CctvOverlay } from "./components/CctvOverlay";
import { DeskScene3D } from "./components/DeskScene3D";
import { JumpscareOverlay } from "./components/JumpscareOverlay";
import { StationFileLab } from "./components/stations/StationFileLab";
import { StationPhone } from "./components/stations/StationPhone";
import { StationLinkQris } from "./components/stations/StationLinkQris";
import { StationAudioDeck } from "./components/stations/StationAudioDeck";
import { ReportCard } from "./components/ReportCard";
import { CctvIcon } from "./components/Icons";
import Noise from "./components/reactbits/Noise";
import Counter from "./components/reactbits/Counter";

const SAVE_KEY = "tahantipu_2027_save_v2";
const SETTINGS_KEY = "tahantipu_2027_settings_v1";
const BASE_URL = import.meta.env?.BASE_URL ?? "/";

interface SavedState {
  difficulty?: DifficultyLevel;
  deckOrder: string[];
  activeDeckPos: number;
  powerPct: number;
  results: Record<string, CaseResult>;
  visitedMap: Record<string, StationId[]>;
  audioTriggeredMap: Record<string, boolean>;
  safeWhisperMap: Record<string, boolean>;
  earphoneSavedMap: Record<string, boolean>;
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

function loadSavedState(allCases: CaseItem[]): SavedState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedState>;
    const validIds = new Set(allCases.map((c) => c.id));
    const deck = (parsed.deckOrder ?? []).filter((id) => validIds.has(id));
    const missing = allCases.map((c) => c.id).filter((id) => !deck.includes(id));
    const mergedDeck = [...deck, ...missing];
    return {
      difficulty:
        parsed.difficulty === "magang" ||
        parsed.difficulty === "standar" ||
        parsed.difficulty === "siaga"
          ? parsed.difficulty
          : "standar",
      deckOrder: mergedDeck.length > 0 ? mergedDeck : shuffleCaseIds(allCases),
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
  const [customCases, setCustomCases] = useState<CaseItem[]>(() => loadCustomCases());
  const allCases = useMemo(() => [...CASES, ...customCases], [customCases]);
  const initialSave = useMemo(() => loadSavedState(allCases), []);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    initialSave?.difficulty ?? "standar"
  );
  const [screen, setScreen] = useState<ScreenRoute>("menu");
  const [showReport, setShowReport] = useState(false);
  const [blackoutActive, setBlackoutActive] = useState(false);
  const [breakerLoadingPct, setBreakerLoadingPct] = useState<number | null>(null);
  const [stationLoadingMap, setStationLoadingMap] = useState<Partial<Record<StationId, number>>>({});

  const [deckOrder, setDeckOrder] = useState<string[]>(
    () => initialSave?.deckOrder ?? shuffleCaseIds(allCases)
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
    const danger = blackoutActive ? 0.9 : intelStage === "door" ? 1 : intelStage === "near" ? 0.72 : 0.25;
    setHorrorAmbience(active, muted, danger);
    return () => {
      if (screen !== "game") {
        setHorrorAmbience(false, true);
      }
    };
  }, [screen, showReport, settings.ambienceEnabled, muted, intelStage, blackoutActive]);

  // Persist current shuffled run whenever playing
  useEffect(() => {
    if (screen !== "game") return;
    try {
      const payload: SavedState = {
        difficulty,
        deckOrder,
        activeDeckPos,
        powerPct,
        results,
        visitedMap,
        audioTriggeredMap,
        safeWhisperMap,
        earphoneSavedMap,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      setHasSavedRun(true);
    } catch {
      // ignore quota errors
    }
  }, [
    screen,
    difficulty,
    deckOrder,
    activeDeckPos,
    powerPct,
    results,
    visitedMap,
    audioTriggeredMap,
    safeWhisperMap,
    earphoneSavedMap,
  ]);

  const activeCase = useMemo(() => {
    const id = deckOrder[activeDeckPos];
    return allCases.find((c) => c.id === id) ?? allCases[0];
  }, [deckOrder, activeDeckPos, allCases]);

  const stats = useMemo(() => computeRunStats(allCases, results), [allCases, results]);
  const currentResult = results[activeCase.id] ?? null;
  const visitedStations = visitedMap[activeCase.id] ?? [];
  const currentAudioTriggered = Boolean(audioTriggeredMap[activeCase.id]);
  const currentSafeWhispered = Boolean(safeWhisperMap[activeCase.id]);
  const currentEarphoneSaved = Boolean(earphoneSavedMap[activeCase.id]);

  const requiredDone = hasCompletedRequiredStations(activeCase, visitedStations);
  const missingStations = activeCase.requiredStations.filter(
    (s) => !visitedStations.includes(s)
  );
  const isDualLocked = !requiredDone;

  const fnafUsageBars = blackoutActive
    ? 0
    : 1 +
      (lampOn ? 1 : 0) +
      (leftDoorClosed ? 1 : 0) +
      (rightDoorClosed ? 1 : 0) +
      (cctvOpen ? 1 : 0) +
      (leftLightOn || rightLightOn ? 1 : 0);

  const diffConfig = DIFFICULTY_PRESETS[difficulty];
  const shiftHourNum = Math.min(6, Math.floor((stats.completedCount / Math.max(1, allCases.length)) * 6));
  const shiftClockText = shiftHourNum === 0 ? "12:00 AM" : `0${shiftHourNum}:00 AM`;
  const powerBrownout = blackoutActive || (settings.horrorMode && powerPct <= 0);

  const triggerBlackout = useCallback(() => {
    playPowerDown(muted);
    setBlackoutActive(true);
    setBreakerLoadingPct(null);
    setLeftDoorClosed(false);
    setRightDoorClosed(false);
    setLeftLightOn(false);
    setRightLightOn(false);
    setLampOn(false);
    setCctvOpen(false);
    // Wipe EVERY active loading progress immediately when blackout strikes!
    setStationLoadingMap({});
  }, [muted]);

  const handlePressSekring3D = useCallback(() => {
    if (!blackoutActive || breakerLoadingPct !== null) return;
    playBreakerClack(muted, false);
    setBreakerLoadingPct(8);
  }, [blackoutActive, breakerLoadingPct, muted]);

  const startStationProcess = useCallback(
    (st: StationId) => {
      if (blackoutActive || visitedStations.includes(st)) return;
      setStationLoadingMap((prev) => {
        if (prev[st] !== undefined) return prev;
        return { ...prev, [st]: 6 };
      });
    },
    [blackoutActive, visitedStations]
  );

  const handleAddCustomCase = (newCase: CaseItem) => {
    const next = [...customCases, newCase];
    setCustomCases(next);
    saveCustomCases(next);
    setDeckOrder((prev) => [...prev, newCase.id]);
  };

  const handleRemoveCustomCase = (caseId: string) => {
    const next = customCases.filter((c) => c.id !== caseId);
    setCustomCases(next);
    saveCustomCases(next);
    setDeckOrder((prev) => prev.filter((id) => id !== caseId));
  };

  const resetShiftThreats = () => {
    setIntelStage("none");
    setIntelCam(null);
    setIntelDoorTimer(0);
    setIntelHoldBlockedSec(0);
    setBlackoutActive(false);
    setBreakerLoadingPct(null);
    setStationLoadingMap({});
    setLeftDoorClosed(false);
    setRightDoorClosed(false);
    setLeftLightOn(false);
    setRightLightOn(false);
    setCctvOpen(false);
  };

  const handleNewGame = (chosenDiff: DifficultyLevel = difficulty) => {
    playBootRelay(muted);
    setDifficulty(chosenDiff);
    const shuffled = shuffleCaseIds(allCases);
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
    if (mode !== "overview" && blackoutActive) return;
    if (mode !== cameraMode) {
      playChairSlide(muted);
      setCameraMode(mode);
    }
  };

  const handleToggleLeftDoor = () => {
    if (blackoutActive || powerBrownout) return;
    setLeftDoorClosed((v) => {
      playDoorSlam(muted, !v);
      return !v;
    });
  };

  const handleToggleRightDoor = () => {
    if (blackoutActive || powerBrownout) return;
    setRightDoorClosed((v) => {
      playDoorSlam(muted, !v);
      return !v;
    });
  };

  const handleToggleLeftLight = () => {
    if (blackoutActive || powerBrownout) return;
    playFlashlightClick(muted);
    setLeftLightOn((v) => {
      const next = !v;
      if (next && intelStage === "door" && intelSide === "left") {
        playWindowScare(muted);
      }
      return next;
    });
    setRightLightOn(false);
  };

  const handleToggleRightLight = () => {
    if (blackoutActive || powerBrownout) return;
    playFlashlightClick(muted);
    setRightLightOn((v) => {
      const next = !v;
      if (next && intelStage === "door" && intelSide === "right") {
        playWindowScare(muted);
      }
      return next;
    });
    setLeftLightOn(false);
  };

  const handleToggleCctv = () => {
    if (blackoutActive || powerBrownout) return;
    playCctvBlip(muted);
    setCctvOpen((v) => !v);
  };

  const handleVolumeChange = (val: number) => {
    if (blackoutActive) return;
    setSpeakerVolume(val);
    playDialTick(muted);
  };

  const handleToggleEarphone = (on: boolean) => {
    if (blackoutActive) return;
    setEarphoneOn(on);
    playDialTick(muted);
  };

  const handleTriggerAudioTrap = () => {
    if (blackoutActive || currentAudioTriggered || currentSafeWhispered) return;
    const outcome = evaluateStickerTap(speakerVolume, earphoneOn);

    if (outcome.isOverload) {
      setAudioTriggeredMap((prev) => ({ ...prev, [activeCase.id]: true }));
      playStickerPrankBlast(muted, speakerVolume, "beaver");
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
    setVisitedMap((prev) => {
      const list = prev[activeCase.id] ?? [];
      if (list.includes("audio")) return prev;
      return { ...prev, [activeCase.id]: [...list, "audio"] };
    });
  };

  const handleStampVerdict = (verdict: VerdictType) => {
    if (blackoutActive || currentResult || isDualLocked) return;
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
      setPowerPct((p) => Math.min(100, Math.round(p + 12)));
      setTimeout(() => playSafeChime(muted), 120);
    }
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
      setStationLoadingMap({});
      const nextCase = allCases.find((c) => c.id === deckOrder[targetIdx]) ?? allCases[0];
      const firstSt = nextCase.requiredStations[0] ?? "hp";
      playChairSlide(muted);
      setCameraMode(firstSt);
      return;
    }
    setShowReport(true);
  };

  // Drive Station Loading Bars (pure deterministic step; cancels immediately on blackout!)
  useEffect(() => {
    if (blackoutActive || screen !== "game" || showReport) return;
    const loadingKeys = Object.keys(stationLoadingMap) as StationId[];
    if (loadingKeys.length === 0) return;

    const tick = window.setTimeout(() => {
      const { nextMap, completed } = stepStationLoading(stationLoadingMap, 12);
      setStationLoadingMap(nextMap);
      if (completed.length > 0) {
        playScanComplete(muted);
        setVisitedMap((prev) => {
          const curr = prev[activeCase.id] ?? [];
          const merged = Array.from(new Set([...curr, ...completed]));
          return { ...prev, [activeCase.id]: merged };
        });
      }
    }, 150);
    return () => window.clearTimeout(tick);
  }, [stationLoadingMap, blackoutActive, screen, showReport, activeCase.id, muted]);

  // Drive Sekring / MCB Breaker Loading Progress (after direct 3D panel click)
  useEffect(() => {
    if (!blackoutActive || breakerLoadingPct === null || screen !== "game" || showReport) return;
    const t = window.setTimeout(() => {
      const { nextPct, restored } = stepBreakerLoading(breakerLoadingPct, 10);
      setBreakerLoadingPct(nextPct);
      if (restored) {
        playBreakerClack(muted, true);
        playBootRelay(muted);
        setBlackoutActive(false);
        setLampOn(true);
        setPowerPct((p) => (p < 35 ? 35 : p));
      }
    }, 170);
    return () => window.clearTimeout(t);
  }, [blackoutActive, breakerLoadingPct, screen, showReport, muted]);

  // FNAF Power Drain & Blackout Trigger on 0%
  useEffect(() => {
    if (screen !== "game" || !settings.horrorMode || showReport || blackoutActive) return;
    const timer = window.setInterval(() => {
      setPowerPct((prev) => {
        if (prev <= 0) return 0;
        return Math.max(0, Number((prev - fnafUsageBars * diffConfig.powerDrainPerTick).toFixed(1)));
      });
    }, 2200);
    return () => window.clearInterval(timer);
  }, [screen, settings.horrorMode, showReport, blackoutActive, fnafUsageBars, diffConfig.powerDrainPerTick]);

  useEffect(() => {
    if (screen === "game" && settings.horrorMode && !showReport && !blackoutActive && powerPct <= 0) {
      triggerBlackout();
    }
  }, [screen, settings.horrorMode, showReport, blackoutActive, powerPct, triggerBlackout]);

  // Periodic MCB Grid Surge Trip ("Jeglek") when heavy electrical usage or grid spike occurs
  useEffect(() => {
    if (screen !== "game" || !settings.horrorMode || showReport || blackoutActive) return;
    const surgeIntervalMs =
      fnafUsageBars >= 4
        ? Math.round(18000 * diffConfig.intelDelayMult)
        : Math.round(34000 * diffConfig.intelDelayMult);
    const t = window.setTimeout(() => {
      if (fnafUsageBars >= 2) {
        triggerBlackout();
      }
    }, surgeIntervalMs);
    return () => window.clearTimeout(t);
  }, [screen, settings.horrorMode, showReport, blackoutActive, fnafUsageBars, diffConfig.intelDelayMult, triggerBlackout]);

  // Horror Intel Stalker Progression & Kidnapping Check
  useEffect(() => {
    if (screen !== "game" || !settings.horrorMode || showReport || currentResult) return;

    if (intelStage === "none") {
      const baseMs =
        activeCase.intelRisk === "high"
          ? 9000
          : activeCase.intelRisk === "medium"
            ? 16000
            : 26000;
      const delayMs = Math.round(baseMs * diffConfig.intelDelayMult);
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
      }, Math.round(6500 * diffConfig.intelDelayMult));
      return () => window.clearTimeout(t);
    }

    if (intelStage === "near") {
      const t = window.setTimeout(() => {
        playIntelFootsteps(muted);
        // Intel quietly reaches doorway with zero HUD alert or countdown beep — rely on footsteps, CCTV & Light [F]/[G]
        setIntelStage("door");
        setIntelCam(intelSide === "left" ? "cam1" : "cam2");
        setIntelDoorTimer(diffConfig.doorGraceSec);
        setIntelHoldBlockedSec(0);
      }, Math.round(6000 * diffConfig.intelDelayMult));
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
        if (!blackoutActive) setEarphoneOn((prev) => !prev);
      } else if (e.key === "l" || e.key === "L") {
        if (!blackoutActive) {
          playFlashlightClick(muted);
          setLampOn((prev) => !prev);
        }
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
          savedProgressText={`${diffConfig.label} · ${shiftClockText}`}
          settings={settings}
          customCases={customCases}
          onAddCustomCase={handleAddCustomCase}
          onRemoveCustomCase={handleRemoveCustomCase}
          onUpdateSettings={setSettings}
          onNewGame={(chosen) => handleNewGame(chosen)}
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
        <BootSequence difficulty={difficulty} onComplete={() => setScreen("game")} />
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
        <JumpscareOverlay
          kidnapReason={kidnapReason}
          difficulty={difficulty}
          muted={muted}
          onRetry={() => handleNewGame(difficulty)}
          onMenu={() => setScreen("menu")}
        />
      </div>
    );
  }

  const liveTriggeredExtra = currentAudioTriggered && !currentResult ? 35 : 0;
  const liveHargaDiri = Math.max(0, stats.hargaDiri - liveTriggeredExtra);
  const intelAtDoor = intelStage === "door";
  const isFullRoomScene = !showReport;

  return (
    <div className={`workspace-app ${isFullRoomScene ? "is-immersive-fnaf" : ""}`}>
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

      {showReport ? (
        <>
          <header className="hud-header">
            <div className="hud-brand-pill">
              <img
                className="hud-logo-svg"
                src={`${BASE_URL}logo-tahantipu.svg`}
                alt="Logo TahanTipu 2027"
              />
              <span className="hud-logo">TAHANTIPU 2027</span>
            </div>
            <div className="hud-right">
              <button type="button" className="hud-report-btn" onClick={() => setShowReport(false)}>
                KEMBALI KE RUANGAN
              </button>
              <button type="button" className="hud-help-btn" onClick={() => setScreen("menu")}>
                MENU
              </button>
            </div>
          </header>
          <main className="report-stage">
            <ReportCard
              stats={stats}
              onRestart={() => handleNewGame(difficulty)}
              onBackToDesk={() => setShowReport(false)}
            />
          </main>
        </>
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
              threatActive={false}
              powerBrownout={powerBrownout}
              blackoutActive={blackoutActive}
              breakerLoadingPct={breakerLoadingPct}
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
              onFlipBreaker={handlePressSekring3D}
              onPosterHonk={() => playPosterHonk(muted)}
            />
          </div>

          {/* PURE FNAF DIEGETIC HUD: Top-Left Case/Actions, Top-Right Clock, Bottom-Left Power, Bottom-Center CCTV / Jeglekan Bar */}
          {cameraMode === "overview" && (
            <>
              <div className="fnaf-hud-tl">
                <div className="fnaf-hud-case-line">
                  <span className="fnaf-case-idx">BERKAS AKTIF</span>
                  <span className="fnaf-case-sep">·</span>
                  <strong className="fnaf-case-name">{activeCase.title}</strong>
                </div>
                <div className="fnaf-hud-links">
                  <button type="button" className="fnaf-link-btn" onClick={() => setScreen("menu")}>
                    MENU
                  </button>
                  <button type="button" className="fnaf-link-btn" onClick={() => setShowReport(true)}>
                    RAPOR
                  </button>
                  <button
                    type="button"
                    className="fnaf-link-btn"
                    onClick={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
                  >
                    SFX: {muted ? "OFF" : "ON"}
                  </button>
                  <button
                    type="button"
                    className="fnaf-link-btn"
                    disabled={blackoutActive}
                    onClick={() => {
                      playFlashlightClick(muted);
                      setLampOn((v) => !v);
                    }}
                  >
                    LAMPU [L]: {blackoutActive ? "PADAM" : lampOn ? "ON" : "OFF"}
                  </button>
                </div>
              </div>

              <div className="fnaf-hud-tr" aria-label="Waktu Shift dan Harga Diri">
                <div className="fnaf-time-big">{shiftClockText}</div>
                <div className="fnaf-night-sub">
                  MODE {diffConfig.label} · HARGA DIRI{" "}
                  <strong className={liveHargaDiri < 70 ? "txt-bad" : "txt-ok"}>
                    <Counter
                      value={liveHargaDiri}
                      fontSize={12}
                      fontWeight={700}
                      textColor={liveHargaDiri < 70 ? "#F87171" : "#4ADE80"}
                      padding={0}
                      gap={1}
                    />
                    %
                  </strong>
                </div>
              </div>

              <div className="fnaf-hud-bl" aria-label="Daya Pos Pengawas">
                <div className={`fnaf-power-readout ${powerBrownout ? "is-low" : ""}`}>
                  Power left: <strong>{Math.round(powerPct)}%</strong>
                </div>
                <div className="fnaf-usage-row">
                  <span>Usage:</span>
                  <span className="fnaf-usage" aria-label={`Pemakaian daya ${fnafUsageBars} bar`}>
                    {Array.from({ length: 4 }).map((_, i) => (
                      <i key={i} className={i < fnafUsageBars ? "on" : ""} />
                    ))}
                  </span>
                </div>
              </div>
            </>
          )}

          {/* Clean Bottom Bar: FNAF CCTV Flip Trigger or Non-Interactive Blackout Status/Loading */}
          <div className="fnaf-bottom-center">
            {cameraMode === "overview" && blackoutActive && breakerLoadingPct !== null && (
              <div
                className="forensic-loading-box breaker-hud-loading"
                role="progressbar"
                aria-valuenow={breakerLoadingPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="forensic-loading-meta">
                  <span>MENGHIDUPKAN PANEL SEKRING &amp; DAYA POS...</span>
                  <strong>{breakerLoadingPct}%</strong>
                </div>
                <div className="forensic-loading-track">
                  <div className="forensic-loading-fill breaker-fill" style={{ width: `${breakerLoadingPct}%` }} />
                </div>
              </div>
            )}

            {cameraMode === "overview" && blackoutActive && breakerLoadingPct === null && (
              <div className="fnaf-blackout-notice" role="status">
                LISTRIK PADAM (PINTU TERBUKA) · TEKAN LANGSUNG TOMBOL SEKRING DI DINDING KIRI
              </div>
            )}

            {cameraMode === "overview" && !blackoutActive && (
              <button
                type="button"
                className="fnaf-flip-bar"
                onClick={handleToggleCctv}
                aria-label="Buka Monitor CCTV [C]"
              >
                <span className="flip-chev" aria-hidden="true">▲ ▲ ▲</span>
                <CctvIcon size={15} />
                <span>MONITOR CCTV [C]</span>
                <span className="flip-chev" aria-hidden="true">▲ ▲ ▲</span>
              </button>
            )}
          </div>

          {cameraMode !== "overview" && (
            <section
              className="station-overlay-grid in-room-console"
              aria-label={`Meja Kerja ${STATION_META[cameraMode].full}`}
            >
              <div className="station-left-col">
                <div className="station-top-nav">
                  <button
                    type="button"
                    className="zoom-out-btn"
                    onClick={() => moveCameraTo("overview")}
                  >
                    &lt; KEMBALI KE KURSI [ESC]
                  </button>
                  <div className="required-tabs-row" role="navigation" aria-label="Pindah Perangkat Meja">
                    {(["file", "hp", "link", "audio"] as StationId[]).map((st, idx) => {
                      const isReq = activeCase.requiredStations.includes(st);
                      const done = visitedStations.includes(st);
                      return (
                        <button
                          key={st}
                          type="button"
                          disabled={blackoutActive}
                          className={`tab-link-btn ${cameraMode === st ? "active" : ""} ${isReq && !done ? "is-req" : ""} ${isReq && done ? "done" : ""}`}
                          onClick={() => moveCameraTo(st)}
                        >
                          [{idx + 1}] {STATION_META[st].short}
                          {isReq && !done ? " *" : ""}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      disabled={blackoutActive}
                      className="tab-link-btn"
                      onClick={handleToggleCctv}
                      title="Pantau CCTV [C]"
                    >
                      CCTV [C]
                    </button>
                  </div>
                </div>

                {cameraMode === "file" && (
                  <StationFileLab
                    item={activeCase}
                    isProcessed={visitedStations.includes("file")}
                    loadingPct={stationLoadingMap.file}
                    blackoutActive={blackoutActive}
                    onStartProcess={() => startStationProcess("file")}
                    onReturnToDesk={() => moveCameraTo("overview")}
                    onJumpStation={(st) => moveCameraTo(st)}
                  />
                )}
                {cameraMode === "hp" && (
                  <StationPhone
                    item={activeCase}
                    muted={muted}
                    isProcessed={visitedStations.includes("hp")}
                    loadingPct={stationLoadingMap.hp}
                    blackoutActive={blackoutActive}
                    stampedVerdict={currentResult?.chosenVerdict ?? null}
                    audioTriggered={currentAudioTriggered}
                    safeWhispered={currentSafeWhispered}
                    earphoneSaved={currentEarphoneSaved}
                    onStartProcess={() => startStationProcess("hp")}
                    onReturnToDesk={() => moveCameraTo("overview")}
                    onTriggerAudioTrap={handleTriggerAudioTrap}
                    onJumpStation={(st) => moveCameraTo(st)}
                  />
                )}
                {cameraMode === "link" && (
                  <StationLinkQris
                    item={activeCase}
                    isProcessed={visitedStations.includes("link")}
                    loadingPct={stationLoadingMap.link}
                    blackoutActive={blackoutActive}
                    onStartProcess={() => startStationProcess("link")}
                    onReturnToDesk={() => moveCameraTo("overview")}
                    onJumpStation={(st) => moveCameraTo(st)}
                  />
                )}
                {cameraMode === "audio" && (
                  <StationAudioDeck
                    item={activeCase}
                    hargaDiri={liveHargaDiri}
                    speakerVolume={speakerVolume}
                    earphoneOn={earphoneOn}
                    isProcessed={visitedStations.includes("audio")}
                    loadingPct={stationLoadingMap.audio}
                    blackoutActive={blackoutActive}
                    audioTriggered={currentAudioTriggered}
                    safeWhispered={currentSafeWhispered}
                    earphoneSaved={currentEarphoneSaved}
                    onStartProcess={() => startStationProcess("audio")}
                    onReturnToDesk={() => moveCameraTo("overview")}
                    onVolumeChange={handleVolumeChange}
                    onToggleEarphone={handleToggleEarphone}
                    onTriggerAudioTrap={handleTriggerAudioTrap}
                    onJumpStation={(st) => moveCameraTo(st)}
                  />
                )}
              </div>

              <aside className="station-verdict-col">
                <div className="case-brief-mini">
                  <div className="case-meta-line">
                    <span>BERKAS AKTIF</span>
                    <span>{activeCase.shortTag}</span>
                  </div>
                  <h3>{activeCase.title}</h3>
                  <p>{activeCase.summary}</p>
                </div>

                {!currentResult ? (
                  <>
                    <div className="clues-note-list">
                      <h4>CATATAN FORENSIK:</h4>
                      <ul>
                        {activeCase.clues.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="stamp-dock">
                      {blackoutActive ? (
                        <div className="dual-gate-box">
                          <span>
                            <strong>LISTRIK POS PADAM:</strong> Kembali ke kursi dan tekan langsung tombol sekring di dinding kiri.
                          </span>
                          <button type="button" className="breaker-quick-btn" onClick={() => moveCameraTo("overview")}>
                            KEMBALI KE KURSI [ESC]
                          </button>
                        </div>
                      ) : isDualLocked ? (
                        <div className="dual-gate-box">
                          <span>
                            <strong>WAJIB PROSES PEMERIKSAAN:</strong> Jalankan loading verifikasi di stasiun bertanda <code>*</code> dulu:
                          </span>
                          <div className="station-jump-row">
                            {missingStations.map((st) => (
                              <button
                                key={st}
                                type="button"
                                className="jump-btn"
                                onClick={() => moveCameraTo(st)}
                              >
                                CEK {STATION_META[st].short.toUpperCase()}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="stamp-status-note">
                          Pemeriksaan tuntas — pilih stempel keputusan:
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={blackoutActive || isDualLocked}
                        className="stamp-btn stamp-btn-red"
                        onClick={() => handleStampVerdict("penipu")}
                      >
                        {activeCase.verdictLabels?.penipu ?? "BLOKIR PENIPU!"}
                      </button>
                      <button
                        type="button"
                        disabled={blackoutActive || isDualLocked}
                        className="stamp-btn stamp-btn-orange"
                        onClick={() => handleStampVerdict("teman-iseng")}
                      >
                        {activeCase.verdictLabels?.["teman-iseng"] ?? "TEMAN ISENG! (PRANK)"}
                      </button>
                      <button
                        type="button"
                        disabled={blackoutActive || isDualLocked}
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
                        ? "LIHAT RAPOR SHIFT"
                        : "BERKAS ACAK BERIKUTNYA"}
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
