import { describe, expect, it } from "vitest";
import { CASES } from "../data/cases";
import { getChatScriptForCase } from "../data/chatScripts";
import {
  computeRunStats,
  evaluateStickerTap,
  evaluateVerdict,
  hasCompletedRequiredStations,
} from "./engine";

describe("TahanTipu 2027 Multi-Station Game Engine", () => {
  it("contains 20 diverse cases including dual-method and news verification cases", () => {
    expect(CASES.length).toBe(20);
    const dualCases = CASES.filter((c) => c.requiredStations.length > 1);
    expect(dualCases.length).toBeGreaterThanOrEqual(8);
    const newsCases = CASES.filter((c) => Boolean(c.newsLab));
    expect(newsCases.length).toBe(5);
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

  it("awards S+ Kepala Lab Forensik 2027 when all 20 cases & dual-method stations pass safely", () => {
    const results = Object.fromEntries(
      CASES.map((c) => [
        c.id,
        evaluateVerdict(c, c.correctVerdict, c.requiredStations, false, c.id === "kasus-02", false),
      ])
    );
    const stats = computeRunStats(CASES, results);
    expect(stats.correctCount).toBe(20);
    expect(stats.dualMethodCompleteCount).toBe(stats.dualMethodTotalCount);
    expect(stats.hargaDiri).toBe(100);
    expect(stats.grade).toBe("S+");
    expect(stats.memeTitle).toBe("Kepala Lab Forensik 2027");
  });

  it("provides distinct interactive chat tactics for scam, prank, and safe cases", () => {
    const scam = getChatScriptForCase(CASES.find((c) => c.id === "kasus-01")!);
    const prank = getChatScriptForCase(CASES.find((c) => c.id === "kasus-02")!);
    const safe = getChatScriptForCase(CASES.find((c) => c.id === "kasus-14")!);

    expect(scam.replyOptions[0].tone).toBe("scam-panic");
    expect(prank.replyOptions[0].tone).toBe("prank-tease");
    expect(safe.replyOptions[0].tone).toBe("verified-calm");
    expect(CASES.every((c) => getChatScriptForCase(c).replyOptions.length >= 2)).toBe(true);
  });
});
