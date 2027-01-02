import type { CaseItem, CaseResult, DifficultyConfig, DifficultyLevel, StationId, VerdictType } from "../types";

export const DIFFICULTY_PRESETS: Record<DifficultyLevel, DifficultyConfig> = {
  magang: {
    id: "magang",
    label: "MAGANG",
    tagline: "Intel lambat · Daya pos hemat · Cocok untuk latihan",
    intelDelayMult: 1.55,
    doorGraceSec: 16,
    powerDrainPerTick: 0.28,
    threatSpawnMs: 32000,
    threatDurationSec: 18,
  },
  standar: {
    id: "standar",
    label: "STANDAR",
    tagline: "Ritme pos jaga FNAF seimbang · Direkomendasikan",
    intelDelayMult: 1.0,
    doorGraceSec: 12,
    powerDrainPerTick: 0.42,
    threatSpawnMs: 24000,
    threatDurationSec: 14,
  },
  siaga: {
    id: "siaga",
    label: "SIAGA 2027",
    tagline: "Intel agresif · Daya cepat terkuras · Pengawasan ketat",
    intelDelayMult: 0.62,
    doorGraceSec: 7,
    powerDrainPerTick: 0.66,
    threatSpawnMs: 15000,
    threatDurationSec: 10,
  },
};

export const INITIAL_HARGA_DIRI = 100;
export const AUDIO_TRAP_PENALTY = 35;
export const WRONG_VERDICT_INTEGRITY_PENALTY = 15;
export const SAFE_VOLUME_THRESHOLD = 20;

export interface RunStats {
  totalCases: number;
  completedCount: number;
  correctCount: number;
  dualMethodCompleteCount: number;
  dualMethodTotalCount: number;
  hargaDiri: number;
  integrity: number;
  audioTrapsTriggered: number;
  safeWhisperedCount: number;
  grade: string;
  memeTitle: string;
  summaryDiagnosis: string[];
}

export function evaluateStickerTap(
  speakerVolume: number,
  earphoneOn = false
): {
  isOverload: boolean;
  penalty: number;
  reason: "earphone" | "low-volume" | "overload";
} {
  if (earphoneOn) {
    return { isOverload: false, penalty: 0, reason: "earphone" };
  }
  if (speakerVolume <= SAFE_VOLUME_THRESHOLD) {
    return { isOverload: false, penalty: 0, reason: "low-volume" };
  }
  return { isOverload: true, penalty: AUDIO_TRAP_PENALTY, reason: "overload" };
}

export function hasCompletedRequiredStations(
  item: CaseItem,
  visitedStations: StationId[]
): boolean {
  return item.requiredStations.every((req) => visitedStations.includes(req));
}

export function evaluateVerdict(
  item: CaseItem,
  chosenVerdict: VerdictType,
  visitedStations: StationId[],
  triggeredAudioTrap: boolean,
  safeWhisperedTrap = false,
  earphoneSaved = false
): CaseResult {
  return {
    caseId: item.id,
    chosenVerdict,
    isCorrect: item.correctVerdict === chosenVerdict,
    visitedStations: [...visitedStations],
    completedRequiredStations: hasCompletedRequiredStations(item, visitedStations),
    triggeredAudioTrap,
    safeWhisperedTrap,
    earphoneSaved,
  };
}

export function computeRunStats(cases: CaseItem[], results: Record<string, CaseResult>): RunStats {
  const resultList = Object.values(results);
  const totalCases = cases.length;
  const completedCount = resultList.length;
  const correctCount = resultList.filter((r) => r.isCorrect).length;
  const audioTrapsTriggered = resultList.filter((r) => r.triggeredAudioTrap).length;
  const safeWhisperedCount = resultList.filter((r) => r.safeWhisperedTrap).length;

  const dualCases = cases.filter((c) => c.requiredStations.length > 1);
  const dualMethodTotalCount = dualCases.length;
  const dualMethodCompleteCount = dualCases.filter(
    (c) => results[c.id]?.completedRequiredStations
  ).length;

  const wrongCount = completedCount - correctCount;
  const hargaDiri = Math.max(0, INITIAL_HARGA_DIRI - audioTrapsTriggered * AUDIO_TRAP_PENALTY);
  const integrity = Math.max(0, 100 - wrongCount * WRONG_VERDICT_INTEGRITY_PENALTY);

  const combined = Math.round(integrity * 0.65 + hargaDiri * 0.35);

  let grade = "C";
  let memeTitle = "Masih Gampang Kepo";
  if (combined >= 92 && audioTrapsTriggered === 0) {
    grade = "S+";
    memeTitle =
      dualMethodCompleteCount === dualMethodTotalCount
        ? "Kepala Lab Forensik 2027"
        : "Master Kenop Senyap 2027";
  } else if (combined >= 80) {
    grade = "A-";
    memeTitle = audioTrapsTriggered > 0 ? "Anti-Pinjol, Korban Kafe" : "Detektif Tahan Banting";
  } else if (combined >= 60) {
    grade = "B";
    memeTitle = "Waspada Tapi Masih Kejebak";
  } else {
    grade = "D";
    memeTitle = "Mangsa Empuk Grup WA";
  }

  const summaryDiagnosis: string[] = [];
  if (completedCount > 0 && correctCount === completedCount) {
    summaryDiagnosis.push(
      `Menuntaskan ${correctCount} berkas teraudit (APK, PDF, Link, QRIS, OTP & Audio) dengan presisi penuh.`
    );
  } else if (completedCount > 0 && correctCount >= Math.ceil(completedCount * 0.7)) {
    summaryDiagnosis.push(
      `Tepat pada ${correctCount} dari ${completedCount} berkas yang sudah diperiksa — perkuat pengecekan stasiun ganda.`
    );
  } else {
    summaryDiagnosis.push(
      `Tepat pada ${correctCount} berkas sejauh ini — biasakan menuntaskan scanning setiap perangkat sebelum memberi stempel.`
    );
  }

  if (dualMethodTotalCount > 0) {
    summaryDiagnosis.push(
      `Berkas Metode Ganda tuntas diperiksa: ${dualMethodCompleteCount} berkas.`
    );
  }

  if (audioTrapsTriggered === 0 && safeWhisperedCount > 0) {
    summaryDiagnosis.push("Cerdas! Memakai mode senyap atau earphone sebelum menguji stiker audio.");
  } else if (audioTrapsTriggered === 0) {
    summaryDiagnosis.push("Harga diri aman 100% — lolos dari semua jebakan stiker bersuara!");
  } else {
    summaryDiagnosis.push(
      `Terjebak ${audioTrapsTriggered}x stiker/audio volume tinggi — Harga Diri tersisa ${hargaDiri}%.`
    );
  }

  return {
    totalCases,
    completedCount,
    correctCount,
    dualMethodCompleteCount,
    dualMethodTotalCount,
    hargaDiri,
    integrity,
    audioTrapsTriggered,
    safeWhisperedCount,
    grade,
    memeTitle,
    summaryDiagnosis,
  };
}

export function stepStationLoading(
  loadingMap: Partial<Record<StationId, number>>,
  delta = 12
): {
  nextMap: Partial<Record<StationId, number>>;
  completed: StationId[];
} {
  const nextMap: Partial<Record<StationId, number>> = {};
  const completed: StationId[] = [];
  for (const key of Object.keys(loadingMap) as StationId[]) {
    const val = (loadingMap[key] ?? 0) + delta;
    if (val >= 100) {
      completed.push(key);
    } else {
      nextMap[key] = val;
    }
  }
  return { nextMap, completed };
}

export function stepBreakerLoading(
  currentPct: number | null,
  delta = 10
): { nextPct: number | null; restored: boolean } {
  if (currentPct === null) return { nextPct: null, restored: false };
  const next = currentPct + delta;
  if (next >= 100) {
    return { nextPct: null, restored: true };
  }
  return { nextPct: next, restored: false };
}

export function shuffleCaseIds(cases: CaseItem[]): string[] {
  const ids = cases.map((c) => c.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}
