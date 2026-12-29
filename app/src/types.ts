export type VerdictType = "penipu" | "teman-iseng" | "aman";

export type StationId = "file" | "hp" | "link" | "audio";

export type DeskCameraMode = "overview" | StationId;

export type ScreenRoute = "menu" | "boot" | "game" | "exit" | "kidnapped";

export type CctvCameraId = "cam1" | "cam2" | "cam3" | "cam4";

export type DifficultyLevel = "magang" | "standar" | "siaga";

export interface DifficultyConfig {
  id: DifficultyLevel;
  label: string;
  tagline: string;
  intelDelayMult: number;
  doorGraceSec: number;
  powerDrainPerTick: number;
  threatSpawnMs: number;
  threatDurationSec: number;
}

export interface GameSettings {
  muted: boolean;
  ambienceEnabled: boolean;
  horrorMode: boolean;
  filmGrain: boolean;
}

export type CaseFormat =
  | "apk"
  | "pdf"
  | "link"
  | "audio-sticker"
  | "qris"
  | "hybrid"
  | "news-ai"
  | "news-timpaan"
  | "news-real";

export interface NewsAnomalyBox {
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  label: string;
  tone: "timpaan" | "ai" | "authentic";
}

export interface NewsLabInfo {
  newsCategory: "ai" | "timpaan" | "asli";
  imageUrl: string;
  sourceDisplay: string;
  headlineShown: string;
  publishedDateShown: string;
  elaSummary: string;
  fontCheckSummary: string;
  aiScorePercent: number;
  aiDetectorSource: string;
  artifactNotes: string[];
  highlightBoxes: NewsAnomalyBox[];
  crossCheckPortal: string;
  crossCheckResult: string;
  verifiedReferenceUrl: string;
}

export interface FileLabInfo {
  fileName: string;
  declaredType: string;
  realMagicBytes: string;
  fileSize: string;
  riskFlags: string[];
  embeddedUrl?: string;
}

export interface LinkQrisInfo {
  displayUrl: string;
  realDestination: string;
  domainAge: string;
  sslStatus: string;
  redirectHops: string[];
  qrisMerchantShown?: string;
  qrisMerchantReal?: string;
}

export interface AudioDeckInfo {
  trackName: string;
  stickerArt: "cat" | "rooster" | "mic" | "beaver";
  stickerImage?: string;
  memeCaption: string;
  playLabel: string;
  rawGainDb: string;
  frequencyNote: string;
  prankBurstText: string;
  prankContext: string;
  safeWhisperText: string;
  safeWhisperContext: string;
}

export interface ChatReplyOption {
  id: string;
  playerText: string;
  senderReaction: string;
  reactionTag: string;
  revealsClue: string;
  tone: "scam-panic" | "prank-tease" | "verified-calm";
}

export interface ChatInteraction {
  incomingAlert?: {
    kind: "scam-call" | "urgency-otp" | "sticker-countdown" | "verified-notice";
    title: string;
    subtitle: string;
    actionLabel: string;
    resolvedNote: string;
  };
  replyOptions: ChatReplyOption[];
}

export interface CaseItem {
  id: string;
  caseNumber: string;
  title: string;
  format: CaseFormat;
  shortTag: string;
  tagTone: "red" | "orange" | "blue" | "green";
  summary: string;
  requiredStations: StationId[];
  roomContext: string;
  chatAppHeader: string;
  senderName: string;
  senderBadge: string;
  timestamp: string;
  messageText: string;
  attachmentLabel: string;
  fileLab?: FileLabInfo;
  linkQris?: LinkQrisInfo;
  audioDeck?: AudioDeckInfo;
  newsLab?: NewsLabInfo;
  chatScript?: ChatInteraction;
  verdictLabels?: Record<VerdictType, string>;
  senderRole?: "Warga / Teman" | "Bumbu Pemerintah" | "Hacker 2026" | "Redaksi Media";
  intelRisk?: "none" | "medium" | "high";
  clues: string[];
  correctVerdict: VerdictType;
  lessonTitle: string;
  lessonPoints: string[];
  tip2027: string;
}

export interface CaseResult {
  caseId: string;
  chosenVerdict: VerdictType;
  isCorrect: boolean;
  visitedStations: StationId[];
  completedRequiredStations: boolean;
  triggeredAudioTrap: boolean;
  safeWhisperedTrap: boolean;
  earphoneSaved?: boolean;
}
