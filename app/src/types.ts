export type VerdictType = "penipu" | "teman-iseng" | "aman";

export type StationId = "file" | "hp" | "link" | "audio";

export type DeskCameraMode = "overview" | StationId;

export type CaseFormat = "apk" | "pdf" | "link" | "audio-sticker" | "qris" | "hybrid";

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
  stickerArt: "cat" | "rooster" | "mic";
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
