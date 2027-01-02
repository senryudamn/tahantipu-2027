import { describe, expect, it } from "vitest";
import { CASES } from "../data/cases";
import { getChatScriptForCase } from "../data/chatScripts";
import { buildCustomCaseItem } from "./customCases";
import {
  DIFFICULTY_PRESETS,
  computeRunStats,
  evaluateStickerTap,
  evaluateVerdict,
  hasCompletedRequiredStations,
  shuffleCaseIds,
  stepBreakerLoading,
  stepStationLoading,
} from "./engine";

describe("TahanTipu 2027 Multi-Station Game Engine", () => {
  it("contains 28 diverse cases including cyber 2026, government, dual-method, and news verification cases", () => {
    expect(CASES.length).toBe(28);
    const dualCases = CASES.filter((c) => c.requiredStations.length > 1);
    expect(dualCases.length).toBeGreaterThanOrEqual(12);
    const newsCases = CASES.filter((c) => Boolean(c.newsLab));
    expect(newsCases.length).toBe(6);
    const govCyberCases = CASES.filter(
      (c) => c.senderRole === "Bumbu Pemerintah" || c.senderRole === "Hacker 2026"
    );
    expect(govCyberCases.length).toBeGreaterThanOrEqual(6);
  });

  it("protects Harga Diri when either volume <= 20% OR earphone mode is active", () => {
    const lowVol = evaluateStickerTap(15, false);
    expect(lowVol.isOverload).toBe(false);
    expect(lowVol.reason).toBe("low-volume");

    const withEarphone = evaluateStickerTap(100, true);
    expect(withEarphone.isOverload).toBe(false);
    expect(withEarphone.penalty).toBe(0);
    expect(withEarphone.reason).toBe("earphone");

    const loudSpeaker = evaluateStickerTap(85, false);
    expect(loudSpeaker.isOverload).toBe(true);
    expect(loudSpeaker.penalty).toBe(35);
    expect(loudSpeaker.reason).toBe("overload");
  });

  it("tracks required multi-station verification accurately", () => {
    const hybridPdfLink = CASES.find((c) => c.id === "kasus-05")!;
    expect(hybridPdfLink.requiredStations).toEqual(["file", "link"]);
    expect(hasCompletedRequiredStations(hybridPdfLink, ["file"])).toBe(false);
    expect(hasCompletedRequiredStations(hybridPdfLink, ["file", "link"])).toBe(true);
  });

  it("awards S+ Kepala Lab Forensik 2027 when all 28 cases & dual-method stations pass safely", () => {
    const results = Object.fromEntries(
      CASES.map((c) => [
        c.id,
        evaluateVerdict(c, c.correctVerdict, c.requiredStations, false, c.id === "kasus-02", false),
      ])
    );
    const stats = computeRunStats(CASES, results);
    expect(stats.correctCount).toBe(28);
    expect(stats.dualMethodCompleteCount).toBe(stats.dualMethodTotalCount);
    expect(stats.hargaDiri).toBe(100);
    expect(stats.grade).toBe("S+");
    expect(stats.memeTitle).toBe("Kepala Lab Forensik 2027");
  });

  it("builds valid custom cases across apk, link, qris, and audio-sticker formats", () => {
    const apkCase = buildCustomCaseItem({
      title: "APK Undangan Nikah Palsu",
      senderName: "+62 812-0000",
      roomContext: "Pos Malam",
      messageText: "Cek undangan apk",
      format: "apk",
      attachmentValue: "undangan.apk",
      correctVerdict: "penipu",
      clueNote: "APK mencuri OTP",
    });
    expect(apkCase.requiredStations).toEqual(["hp", "file"]);
    expect(apkCase.fileLab?.fileName).toBe("undangan.apk");

    const prankCase = buildCustomCaseItem({
      title: "Stiker Kaget Grup",
      senderName: "Budi",
      roomContext: "Kelas",
      messageText: "Cek ini",
      format: "audio-sticker",
      attachmentValue: "Berang2.webp",
      correctVerdict: "teman-iseng",
      clueNote: "Volume keras",
    });
    expect(prankCase.requiredStations).toEqual(["hp", "audio"]);
    expect(prankCase.audioDeck?.stickerArt).toBe("beaver");
  });

  it("shuffles the deck cleanly without dropping or duplicating cases", () => {
    const shuffled = shuffleCaseIds(CASES);
    expect(shuffled.length).toBe(CASES.length);
    expect(new Set(shuffled).size).toBe(CASES.length);
  });

  it("provides distinct interactive chat tactics for scam, prank, and safe cases", () => {
    const scam = getChatScriptForCase(CASES.find((c) => c.id === "kasus-01")!);
    const prank = getChatScriptForCase(CASES.find((c) => c.id === "kasus-02")!);
    const safe = getChatScriptForCase(CASES.find((c) => c.id === "kasus-14")!);
    expect(scam.replyOptions[0].tone).toBe("scam-panic");
    expect(prank.replyOptions[0].tone).toBe("prank-tease");
    expect(safe.replyOptions[0].tone).toBe("verified-calm");
    expect(CASES.every((c) => getChatScriptForCase(c).replyOptions.length >= 2)).toBe(true);
    expect(scam.replyOptions.length).toBeGreaterThanOrEqual(2);
    expect(prank.incomingAlert?.kind).toBe("sticker-countdown");
    expect(safe.incomingAlert?.kind).toBe("verified-notice");
  });

  it("scales FNAF intel pressure and power drain monotonically across difficulty levels", () => {
    expect(DIFFICULTY_PRESETS.magang.intelDelayMult).toBeGreaterThan(
      DIFFICULTY_PRESETS.standar.intelDelayMult
    );
    expect(DIFFICULTY_PRESETS.standar.intelDelayMult).toBeGreaterThan(
      DIFFICULTY_PRESETS.siaga.intelDelayMult
    );
    expect(DIFFICULTY_PRESETS.siaga.powerDrainPerTick).toBeGreaterThan(
      DIFFICULTY_PRESETS.magang.powerDrainPerTick
    );
  });

  it("steps station loading synchronously and reports completed stations at 100%", () => {
    const step1 = stepStationLoading({ link: 80, hp: 90 }, 12);
    expect(step1.nextMap).toEqual({ link: 92 });
    expect(step1.completed).toEqual(["hp"]);

    const step2 = stepStationLoading(step1.nextMap, 12);
    expect(step2.nextMap).toEqual({});
    expect(step2.completed).toEqual(["link"]);
  });

  it("steps MCB sekring loading sequentially until power restoration at 100%", () => {
    const s1 = stepBreakerLoading(10, 45);
    expect(s1).toEqual({ nextPct: 55, restored: false });
    const s2 = stepBreakerLoading(s1.nextPct, 45);
    expect(s2).toEqual({ nextPct: null, restored: true });
    expect(stepBreakerLoading(null, 20)).toEqual({ nextPct: null, restored: false });
  });
});
