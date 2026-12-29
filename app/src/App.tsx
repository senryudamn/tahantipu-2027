import React, { useEffect, useMemo, useState } from "react";
import { CASES } from "./data/cases";
import type { CaseResult, DeskCameraMode, StationId, VerdictType } from "./types";
import {
  computeRunStats,
  evaluateStickerTap,
  evaluateVerdict,
  hasCompletedRequiredStations,
} from "./utils/engine";
import {
  playBootRelay,
  playChairSlide,
  playChatPop,
  playDialTick,
  playSafeChime,
  playStampThud,
  playStickerPrankBlast,
  playThreatBeep,
} from "./utils/audio";
import { BootSequence } from "./components/BootSequence";
import { DeskScene3D } from "./components/DeskScene3D";
import { StationFileLab } from "./components/stations/StationFileLab";
import { StationPhone } from "./components/stations/StationPhone";
import { StationLinkQris } from "./components/stations/StationLinkQris";
import { StationAudioDeck } from "./components/stations/StationAudioDeck";
import { ReportCard } from "./components/ReportCard";
import Noise from "./components/reactbits/Noise";
import Counter from "./components/reactbits/Counter";
import SquishSwitch from "./components/reactbits/SquishSwitch";
import StickerPeel from "./components/reactbits/StickerPeel";

type CaseFilter = "all" | "dual" | "berita" | "link-qris" | "file" | "audio" | "aman";

const SAVE_KEY = "tahantipu_2027_save_v1";

interface SavedState {
  results: Record<string, CaseResult>;
  visitedMap: Record<string, StationId[]>;
  audioTriggeredMap: Record<string, boolean>;
  safeWhisperMap: Record<string, boolean>;
  earphoneSavedMap: Record<string, boolean>;
  guideDismissed?: boolean;
}

function loadSavedState(): SavedState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      return {
        results: {},
        visitedMap: {},
        audioTriggeredMap: {},
        safeWhisperMap: {},
        earphoneSavedMap: {},
        guideDismissed: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<SavedState>;
    return {
      results: parsed.results ?? {},
      visitedMap: parsed.visitedMap ?? {},
      audioTriggeredMap: parsed.audioTriggeredMap ?? {},
      safeWhisperMap: parsed.safeWhisperMap ?? {},
      earphoneSavedMap: parsed.earphoneSavedMap ?? {},
      guideDismissed: Boolean(parsed.guideDismissed),
    };
  } catch {
    return {
      results: {},
      visitedMap: {},
      audioTriggeredMap: {},
      safeWhisperMap: {},
      earphoneSavedMap: {},
      guideDismissed: false,
    };
  }
}

const STATION_META: Record<StationId, { num: string; short: string; full: string }> = {
  file: { num: "①", short: "Bedah File", full: "Laptop Bedah File (.PDF/.APK)" },
  hp: { num: "②", short: "Layar HP", full: "Layar HP & Konteks Chat" },
  link: { num: "③", short: "Link & QRIS", full: "Monitor Analisis Link & QRIS" },
  audio: { num: "④", short: "Rak Audio", full: "Rak Audio PVM & VU Harga Diri" },
};

export const App: React.FC = () => {
  const initial = useMemo(() => loadSavedState(), []);

  const [showReport, setShowReport] = useState(false);
  const [showCaseDrawer, setShowCaseDrawer] = useState(false);
  const [showGuide, setShowGuide] = useState(!initial.guideDismissed);
  const [caseFilter, setCaseFilter] = useState<CaseFilter>("all");
  const [activeCaseIndex, setActiveCaseIndex] = useState(0);
  const [cameraMode, setCameraMode] = useState<DeskCameraMode>("overview");

  const [results, setResults] = useState<Record<string, CaseResult>>(initial.results);
  const [visitedMap, setVisitedMap] = useState<Record<string, StationId[]>>(initial.visitedMap);
  const [audioTriggeredMap, setAudioTriggeredMap] = useState<Record<string, boolean>>(
    initial.audioTriggeredMap
  );
  const [safeWhisperMap, setSafeWhisperMap] = useState<Record<string, boolean>>(
    initial.safeWhisperMap
  );
  const [earphoneSavedMap, setEarphoneSavedMap] = useState<Record<string, boolean>>(
    initial.earphoneSavedMap
  );
  const [speakerVolume, setSpeakerVolume] = useState(85);
  const [earphoneOn, setEarphoneOn] = useState(false);
  const [muted, setMuted] = useState(false);

  // FNAF Night-Shift state & Entrance Boot Sequence
  const [showBoot, setShowBoot] = useState(true);
  const [fnafShiftMode, setFnafShiftMode] = useState(true);
  const [lampOn, setLampOn] = useState(true);
  const [powerPct, setPowerPct] = useState(100);
  const [activeThreat, setActiveThreat] = useState<{
    kind: "scam-call" | "prank-bomb";
    title: string;
    actionLabel: string;
    secondsLeft: number;
  } | null>(null);

  useEffect(() => {
    try {
      const payload: SavedState = {
        results,
        visitedMap,
        audioTriggeredMap,
        safeWhisperMap,
        earphoneSavedMap,
        guideDismissed: !showGuide,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [results, visitedMap, audioTriggeredMap, safeWhisperMap, earphoneSavedMap, showGuide]);

  const activeCase = CASES[activeCaseIndex];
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

  const filteredCases = useMemo(() => {
    return CASES.map((c, idx) => ({ item: c, index: idx })).filter(({ item }) => {
      if (caseFilter === "all") return true;
      if (caseFilter === "dual") return item.requiredStations.length > 1;
      if (caseFilter === "berita") return Boolean(item.newsLab);
      if (caseFilter === "link-qris") return item.format === "link" || item.format === "qris";
      if (caseFilter === "file") return item.format === "apk" || item.format === "pdf";
      if (caseFilter === "audio") return item.format === "audio-sticker";
      return item.correctVerdict === "aman";
    });
  }, [caseFilter]);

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

  const selectCase = (idx: number, autoFocusFirstStation = true) => {
    setActiveCaseIndex(idx);
    setSpeakerVolume(85);
    setEarphoneOn(false);
    setShowCaseDrawer(false);
    setShowReport(false);
    const targetCase = CASES[idx];
    if (autoFocusFirstStation) {
      const firstSt = targetCase.requiredStations[0] ?? "hp";
      playChairSlide(muted);
      setCameraMode(firstSt);
      setVisitedMap((prev) => {
        const list = prev[targetCase.id] ?? [];
        if (list.includes(firstSt)) return prev;
        return { ...prev, [targetCase.id]: [...list, firstSt] };
      });
    } else {
      setCameraMode("overview");
    }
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
      playStickerPrankBlast(muted, speakerVolume, activeCase.audioDeck?.stickerArt);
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
        outcome.reason === "earphone" ? 20 : Math.max(10, speakerVolume),
        activeCase.audioDeck?.stickerArt
      );
      if (cameraMode !== "audio") {
        moveCameraTo("audio");
      }
    }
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
    const nextUnfinished = CASES.findIndex((c, idx) => idx > activeCaseIndex && !results[c.id]);
    if (nextUnfinished !== -1) {
      selectCase(nextUnfinished, true);
      return;
    }
    const anyUnfinished = CASES.findIndex((c) => !results[c.id]);
    if (anyUnfinished !== -1) {
      selectCase(anyUnfinished, true);
      return;
    }
    setShowReport(true);
  };

  const handleRestart = () => {
    setResults({});
    setVisitedMap({});
    setAudioTriggeredMap({});
    setSafeWhisperMap({});
    setEarphoneSavedMap({});
    setSpeakerVolume(85);
    setEarphoneOn(false);
    setPowerPct(100);
    setLampOn(true);
    setActiveThreat(null);
    setActiveCaseIndex(0);
    setCameraMode("overview");
    setShowReport(false);
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
  };

  const fnafUsageBars =
    1 + (lampOn ? 1 : 0) + (earphoneOn ? 1 : 0) + (cameraMode !== "overview" ? 1 : 0);
  const shiftHourNum = Math.min(6, Math.floor((stats.completedCount / CASES.length) * 6));
  const shiftClockText =
    shiftHourNum === 0 ? "12:00 AM" : `0${shiftHourNum}:00 AM`;
  const powerBrownout = fnafShiftMode && powerPct <= 12;

  const handleDefendThreat = () => {
    if (!activeThreat) return;
    playChatPop(muted);
    setActiveThreat(null);
    setPowerPct((p) => Math.min(100, p + 4));
  };

  useEffect(() => {
    if (!fnafShiftMode || showBoot || showReport) return;
    const drainTimer = window.setInterval(() => {
      setPowerPct((prev) => Math.max(0, Number((prev - fnafUsageBars * 0.45).toFixed(1))));
    }, 2500);
    return () => window.clearInterval(drainTimer);
  }, [fnafShiftMode, fnafUsageBars, showBoot, showReport]);

  useEffect(() => {
    if (!fnafShiftMode || showBoot || showReport || currentResult) return;
    if (activeThreat) {
      const tick = window.setTimeout(() => {
        if (activeThreat.secondsLeft <= 1) {
          if (activeThreat.kind === "prank-bomb" && !earphoneOn && speakerVolume > 20) {
            playStickerPrankBlast(muted, speakerVolume, activeCase.audioDeck?.stickerArt ?? "cat");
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
          ? `SERANGAN STIKER 100dB (${activeCase.senderName})`
          : `PANGGILAN SPOOF / PANIK (${activeCase.senderName})`,
        actionLabel: isPrank ? "BUNGKAM STIKER [B]" : "TOLAK & BLOKIR [B]",
        secondsLeft: 14,
      });
    }, 22000);

    return () => window.clearTimeout(spawnTimer);
  }, [fnafShiftMode, showBoot, showReport, currentResult, activeThreat, activeCase, earphoneOn, speakerVolume, muted]);

  useEffect(() => {
    if (showReport) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "0") {
        moveCameraTo("overview");
      } else if (e.key === "1") {
        moveCameraTo("file");
      } else if (e.key === "2") {
        moveCameraTo("hp");
      } else if (e.key === "3") {
        moveCameraTo("link");
      } else if (e.key === "4") {
        moveCameraTo("audio");
      } else if (e.key === "h" || e.key === "H") {
        setEarphoneOn((prev) => !prev);
      } else if (e.key === "l" || e.key === "L") {
        setLampOn((prev) => !prev);
      } else if ((e.key === "b" || e.key === "B") && activeThreat) {
        handleDefendThreat();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const liveTriggeredExtra = currentAudioTriggered && !currentResult ? 35 : 0;
  const liveHargaDiri = Math.max(0, stats.hargaDiri - liveTriggeredExtra);

  return (
    <div className="workspace-app">
      {showBoot && (
        <BootSequence
          onComplete={() => {
            playBootRelay(muted);
            setShowBoot(false);
          }}
        />
      )}
      <Noise fixed opacity={0.055} fps={0} blendMode="multiply" contrast={0.45} zIndex={1} />

      <header className="hud-header">
        <div className="hud-left">
          <div className="hud-brand-pill">
            <span className="hud-logo">TAHANTIPU 2027</span>
            <button
              type="button"
              className="case-switcher-btn"
              onClick={() => setShowCaseDrawer((s) => !s)}
            >
              {activeCase.caseNumber} / {CASES.length}: {activeCase.title} ▾
            </button>
          </div>
        </div>

        {!showReport && (
          <nav className="seat-switcher" aria-label="Pindah Stasiun Meja Kerja">
            <button
              type="button"
              className={`seat-btn ${cameraMode === "overview" ? "active" : ""}`}
              onClick={() => moveCameraTo("overview")}
            >
              [0] Meja Utuh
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
                  [{idx + 1}] {STATION_META[st].num} {STATION_META[st].short}
                  {req && !done && <span className="req-dot" title="Wajib diperiksa" />}
                  {done && <span className="done-check">✓</span>}
                </button>
              );
            })}
          </nav>
        )}

        <div className="hud-right">
          <div className="hud-stat">
            <span className="hud-stat-lbl">SELESAI</span>
            <strong className="hud-counter">
              <Counter
                value={stats.completedCount}
                fontSize={15}
                fontWeight={700}
                textColor="#161616"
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
                textColor={liveHargaDiri < 70 ? "#B92622" : "#1E8E54"}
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
              onChange={(on) => setMuted(!on)}
              trackColor="#CBD5E1"
              trackOnColor="#1E8E54"
              width={46}
              height={24}
              ariaLabel="Aktifkan efek suara"
            />
          </div>
          <button
            type="button"
            className="hud-help-btn"
            onClick={() => {
              setCameraMode("overview");
              setShowReport(false);
              setShowGuide((g) => !g);
            }}
            aria-label="Panduan Cara Main"
            title="Cara Main"
          >
            ?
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

      {showCaseDrawer && !showReport && (
        <section className="case-drawer" aria-label={`Daftar ${CASES.length} Berkas Kasus`}>
          <div className="drawer-top">
            <div>
              <h2>ARSIP {CASES.length} BERKAS KASUS MASUK (2027)</h2>
              <p>
                Pilih kasus mana saja — kasus berlabel <strong>METODE GANDA</strong> wajib diperiksa di 2 stasiun sebelum distempel!
              </p>
            </div>
            <button type="button" className="drawer-close-btn" onClick={() => setShowCaseDrawer(false)}>
              TUTUP ✕
            </button>
          </div>

          <div className="drawer-filters">
            {(
              [
                ["all", `Semua (${CASES.length})`],
                ["dual", `Metode Ganda (${CASES.filter((c) => c.requiredStations.length > 1).length})`],
                ["berita", `Berita AI & Timpaan (${CASES.filter((c) => Boolean(c.newsLab)).length})`],
                ["file", "PDF & APK"],
                ["link-qris", "Link & QRIS"],
                ["audio", "Stiker Suara"],
                ["aman", "Pesan Aman / Fakta"],
              ] as [CaseFilter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`filter-pill ${caseFilter === id ? "active" : ""}`}
                onClick={() => setCaseFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="drawer-grid">
            {filteredCases.map(({ item, index }) => {
              const res = results[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`drawer-case-card ${index === activeCaseIndex ? "is-current" : ""} ${res ? "is-solved" : ""}`}
                  onClick={() => selectCase(index, true)}
                >
                  <div className="drawer-card-head">
                    <span className="case-num-pill">{item.caseNumber}</span>
                    <span className={`risk-tag tag-${item.tagTone}`}>{item.shortTag}</span>
                  </div>
                  <strong>{item.title}</strong>
                  <span className="drawer-stations-row">
                    Wajib: {item.requiredStations.map((s) => STATION_META[s].num + " " + STATION_META[s].short).join(" + ")}
                  </span>
                  {res && (
                    <span className={res.isCorrect ? "res-ok" : "res-bad"}>
                      {res.isCorrect ? "✓ Tepat" : "✕ Keliru"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {showReport ? (
        <main className="report-stage">
          <ReportCard
            stats={stats}
            onRestart={handleRestart}
            onBackToDesk={() => setShowReport(false)}
          />
        </main>
      ) : (
        <main className={`workspace-stage ${cameraMode === "overview" ? "mode-overview" : "mode-zoomed"}`}>
          {/* FNAF Night-Shift Telemetry & Controls Strip */}
          <div className="fnaf-hud-strip" role="region" aria-label="Status Shift Malam FNAF">
            <div className="fnaf-strip-left">
              <div className="fnaf-chip fnaf-clock">
                <span className="fnaf-lbl">SHIFT</span>
                <strong>{shiftClockText}</strong>
              </div>
              <div className={`fnaf-chip ${powerBrownout ? "is-low" : ""}`}>
                <span className="fnaf-lbl">DAYA POS</span>
                <strong>{Math.round(powerPct)}%</strong>
                <span className="fnaf-usage" aria-label={`Pemakaian daya ${fnafUsageBars} bar`}>
                  {Array.from({ length: 4 }).map((_, i) => (
                    <i key={i} className={i < fnafUsageBars ? "on" : ""} />
                  ))}
                </span>
              </div>
            </div>

            {activeThreat && (
              <div className="fnaf-threat-inline" role="alert">
                <span>
                  ⚠ <strong>{activeThreat.title}</strong> ({activeThreat.secondsLeft}d)
                </span>
                <button type="button" className="fnaf-defend-btn" onClick={handleDefendThreat}>
                  {activeThreat.actionLabel}
                </button>
              </div>
            )}

            <div className="fnaf-strip-right">
              <button
                type="button"
                className={`fnaf-toggle-btn ${lampOn ? "on" : ""}`}
                onClick={() => setLampOn((v) => !v)}
                title="Matikan/nyalakan lampu meja untuk menghemat daya [L]"
              >
                {lampOn ? "LAMPU: ON [L]" : "LAMPU: OFF [L]"}
              </button>
              <button
                type="button"
                className={`fnaf-toggle-btn ${fnafShiftMode ? "on" : ""}`}
                onClick={() => {
                  setFnafShiftMode((m) => !m);
                  setActiveThreat(null);
                }}
                title="Aktif/Jeda serangan timer FNAF"
              >
                {fnafShiftMode ? "FNAF: AKTIF" : "MODE SANTAI"}
              </button>
            </div>
          </div>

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
              threatActive={Boolean(activeThreat)}
              powerBrownout={powerBrownout}
              shiftClockText={shiftClockText}
              onSelectStation={(st) => moveCameraTo(st)}
            />

            {cameraMode === "overview" && showGuide && (
              <div className="onboarding-banner" role="region" aria-label="Panduan Cepat 3 Langkah">
                <div className="onboarding-steps">
                  <strong>CARA MAIN KILAT:</strong>
                  <span>① Klik objek meja bertanda kuning <b>PERIKSA!</b></span>
                  <span>② Putar kenop <b>Vol &le;20%</b> atau colok <b>Earphone [H]</b> sebelum uji stiker suara</span>
                  <span>③ Banting stempel keputusanmu!</span>
                </div>
                <button
                  type="button"
                  className="onboarding-close"
                  onClick={() => setShowGuide(false)}
                >
                  MENGERTI ✓
                </button>
              </div>
            )}

            {cameraMode === "overview" && (
              <div className="overview-sticker-prop" title="Kelupas stiker di meja kerja!">
                <StickerPeel
                  imageSrc={`${import.meta.env?.BASE_URL ?? "/"}stickers/awas-stiker.svg`}
                  width={136}
                  finish="matte"
                  peelBackHoverPct={28}
                  draggable={false}
                  rotate={-3}
                />
              </div>
            )}
          </div>

          {cameraMode === "overview" && (
            <section className="overview-brief-bar" aria-label="Ringkasan Kasus Aktif">
              <div className="brief-left">
                <div className="brief-tags">
                  <span className="case-num-pill">{activeCase.caseNumber}</span>
                  <span className={`risk-tag tag-${activeCase.tagTone}`}>{activeCase.shortTag}</span>
                  <span className="req-summary">
                    Wajib Periksa:{" "}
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
                  DUDUK &amp; PERIKSA STASIUN {STATION_META[activeCase.requiredStations[0]].num} →
                </button>
                <button
                  type="button"
                  className="btn-secondary-desk"
                  onClick={() => setShowCaseDrawer(true)}
                >
                  PILIH DARI {CASES.length} KASUS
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
                    <span>Checklist {activeCase.caseNumber}:</span>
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
                    <span className="case-num-pill">{activeCase.caseNumber}</span>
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
                        : "LANJUT KASUS BERIKUTNYA →"}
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
