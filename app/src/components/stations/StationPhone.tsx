import React, { useEffect, useState } from "react";
import type { CaseItem, StationId, VerdictType } from "../../types";
import { getChatScriptForCase } from "../../data/chatScripts";
import { playChatPop } from "../../utils/audio";

interface StationPhoneProps {
  item: CaseItem;
  muted: boolean;
  isProcessed: boolean;
  loadingPct?: number;
  blackoutActive: boolean;
  stampedVerdict: VerdictType | null;
  audioTriggered: boolean;
  safeWhispered: boolean;
  earphoneSaved: boolean;
  onStartProcess: () => void;
  onReturnToDesk?: () => void;
  onTriggerAudioTrap: () => void;
  onJumpStation: (station: StationId) => void;
}

const BASE_URL = import.meta.env?.BASE_URL ?? "/";

const FALLBACK_STICKER_BY_ART: Record<"cat" | "rooster" | "mic" | "beaver", string> = {
  cat: `${BASE_URL}stickers/meme-beaver-idle.png`,
  rooster: `${BASE_URL}stickers/meme-beaver-idle.png`,
  mic: `${BASE_URL}stickers/meme-beaver-idle.png`,
  beaver: `${BASE_URL}stickers/meme-beaver-idle.png`,
};
const SCREAM_STICKER_SRC = `${BASE_URL}stickers/meme-beaver-scream.png`;

const MutedBadgeIcon: React.FC = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M11 5L6 9H2v6h4l5 4V5z" fill="currentColor" />
    <line x1="22" y1="9" x2="16" y2="15" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    <line x1="16" y1="9" x2="22" y2="15" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const StationPhone: React.FC<StationPhoneProps> = ({
  item,
  muted,
  isProcessed,
  loadingPct,
  blackoutActive,
  stampedVerdict,
  audioTriggered,
  safeWhispered,
  earphoneSaved,
  onStartProcess,
  onReturnToDesk,
  onTriggerAudioTrap,
  onJumpStation,
}) => {
  const deck = item.audioDeck;
  const news = item.newsLab;
  const chatScript = getChatScriptForCase(item);
  const stickerSrc = deck
    ? deck.stickerImage ?? FALLBACK_STICKER_BY_ART[deck.stickerArt]
    : undefined;

  const [selectedReplyId, setSelectedReplyId] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    setSelectedReplyId(null);
    setIsTyping(false);
  }, [item.id]);

  const activeReply = selectedReplyId
    ? chatScript.replyOptions.find((r) => r.id === selectedReplyId) ?? null
    : null;

  const handleSelectReply = (replyId: string) => {
    if (blackoutActive || isTyping || selectedReplyId === replyId) return;
    playChatPop(muted);
    setSelectedReplyId(replyId);
    setIsTyping(true);
    window.setTimeout(() => {
      setIsTyping(false);
      playChatPop(muted);
    }, 320);
  };

  return (
    <div className="hw-phone-stage">
      <div className={`hw-phone-shell ${audioTriggered ? "phone-shake" : ""}`}>
        {/* Physical chassis side buttons */}
        <span className="hw-phone-btn-vol-up" aria-hidden="true" />
        <span className="hw-phone-btn-vol-dn" aria-hidden="true" />
        <span className="hw-phone-btn-power" aria-hidden="true" />

        {/* Physical top earpiece bezel */}
        <div className="hw-phone-top-bezel">
          <span className="hw-phone-cam" aria-hidden="true" />
          <span className="hw-phone-earpiece" aria-hidden="true" />
          <span className="hw-phone-hwtag">② HP TARGET</span>
        </div>

        {/* Live Dark WhatsApp Screen Inside Bezel */}
        <div className="hw-phone-screen">
          {blackoutActive ? (
            <div className="station-blackout-screen phone-blackout" role="alert">
              <div className="blackout-code">HP OFFLINE // DAYA MATI</div>
              <strong>Listrik Pos Padam (Jeglek)</strong>
              <p>Router &amp; pengisi daya HP terputus. Seluruh proses loading HP ter-reset.</p>
              {onReturnToDesk && (
                <button type="button" className="breaker-quick-btn" onClick={onReturnToDesk}>
                  KEMBALI KE KURSI &amp; TEKAN SEKRING
                </button>
              )}
            </div>
          ) : (
            <>
              <div className={`wa-header ${audioTriggered ? "wa-header-alert" : ""}`}>
                <div className="wa-avatar" aria-hidden="true">
                  {item.senderName.slice(0, 2).toUpperCase()}
                </div>
                <div className="wa-meta">
                  <div className="wa-title">{item.chatAppHeader}</div>
                  <div className="wa-sub">
                    {isTyping ? "sedang mengetik..." : `${item.senderName} · ${item.senderBadge}`}
                  </div>
                </div>
                <span className="wa-context-pill">{item.timestamp}</span>
              </div>

              <div className="wa-body">
                <div className="wa-day-chip">KONTEKS: {item.roomContext}</div>

                <div className="wa-bubble">
                  <div className="wa-sender-row">
                    <span className="wa-sender-name">{item.senderName}</span>
                    <span className="wa-sender-badge">{item.senderBadge}</span>
                  </div>
                  <p className="wa-text">{item.messageText}</p>
                  <span className="wa-msg-time">{item.timestamp}</span>
                </div>

                {!isProcessed && (
                  <div className="station-process-gate phone-gate">
                    {loadingPct !== undefined ? (
                      <div className="forensic-loading-box" role="progressbar" aria-valuenow={loadingPct} aria-valuemin={0} aria-valuemax={100}>
                        <div className="forensic-loading-meta">
                          <span>MEMERIKSA IDENTITAS PENGIRIM &amp; LAMPIRAN...</span>
                          <strong>{loadingPct}%</strong>
                        </div>
                        <div className="forensic-loading-track">
                          <div className="forensic-loading-fill" style={{ width: `${loadingPct}%` }} />
                        </div>
                      </div>
                    ) : (
                      <button type="button" className="station-process-btn" onClick={onStartProcess}>
                        PROSES VERIFIKASI KONTAK &amp; CHAT
                      </button>
                    )}
                  </div>
                )}

            {/* Authentic WhatsApp Square Meme Sticker Tile with top-right muted badge */}
            {deck && stickerSrc && !audioTriggered && !safeWhispered && (
              <div className="wa-sticker-msg">
                <button
                  type="button"
                  className="wa-sticker-tile"
                  onClick={onTriggerAudioTrap}
                  aria-label={`Putar stiker suara: ${deck.memeCaption}`}
                >
                  <img
                    className="wa-sticker-img"
                    src={stickerSrc}
                    alt={deck.memeCaption}
                    loading="eager"
                  />
                  <span className="wa-sticker-mute-badge" title="Stiker Bersuara (Tap)">
                    <MutedBadgeIcon />
                  </span>
                  <span className="wa-sticker-tap-pill">▶ {deck.playLabel}</span>
                </button>
                <div className="wa-sticker-meta-row">
                  <span className="wa-sticker-label">{deck.memeCaption}</span>
                  <span className="wa-sticker-time">{item.timestamp} ✓✓</span>
                </div>
              </div>
            )}

            {deck && audioTriggered && (
              <div className="prank-explosion-card" role="alert">
                <div className="prank-explosion-inner">
                  {stickerSrc && (
                    <img
                      className="prank-mini-thumb"
                      src={SCREAM_STICKER_SRC}
                      alt={deck.memeCaption}
                    />
                  )}
                  <div>
                    <div className="prank-boom-title">{deck.prankBurstText}</div>
                    <div className="prank-boom-sub">{deck.prankContext}</div>
                    <div className="prank-penalty-pill">KEPRANK · HARGA DIRI -35</div>
                  </div>
                </div>
              </div>
            )}

            {deck && safeWhispered && (
              <div className="safe-whisper-card" role="status">
                <div className="safe-whisper-inner">
                  {stickerSrc && (
                    <img
                      className="prank-mini-thumb"
                      src={SCREAM_STICKER_SRC}
                      alt={deck.memeCaption}
                    />
                  )}
                  <div>
                    <div className="safe-whisper-title">
                      {earphoneSaved
                        ? "UNTUNG PAKAI EARPHONE! KAFE TETAP TENANG!"
                        : deck.safeWhisperText}
                    </div>
                    <div className="safe-whisper-sub">{deck.safeWhisperContext}</div>
                    <div className="safe-whisper-pill">HARGA DIRI AMAN 100% ✓</div>
                  </div>
                </div>
              </div>
            )}

            {!deck && news && (
              <div className="wa-news-card">
                <img
                  className="wa-news-img"
                  src={news.imageUrl}
                  alt={news.headlineShown}
                  loading="eager"
                />
                <div className="wa-news-meta">
                  <span className="wa-news-source">{news.sourceDisplay}</span>
                  <strong className="wa-news-headline">{news.headlineShown}</strong>
                </div>
              </div>
            )}

            {!deck && !news && (
              <div className="hp-attachment-preview">
                <span className="lab-lbl">LAMPIRAN / MEDIA TERDETEKSI:</span>
                <strong>{item.attachmentLabel}</strong>
              </div>
            )}

            {/* Interactive Interrogation / Banter Chat Thread */}
            {activeReply && (
              <>
                <div className="wa-bubble wa-outgoing">
                  <p className="wa-text">{activeReply.playerText}</p>
                  <span className="wa-msg-time">{item.timestamp} ✓✓</span>
                </div>

                {isTyping ? (
                  <div className="wa-typing-pill">
                    {item.senderName} sedang mengetik balasan...
                  </div>
                ) : (
                  <div className={`wa-bubble wa-reaction-bubble tone-${activeReply.tone}`}>
                    <div className="wa-sender-row">
                      <span className="wa-sender-name">{item.senderName}</span>
                      <span className="wa-reaction-tag">{activeReply.reactionTag}</span>
                    </div>
                    <p className="wa-text">{activeReply.senderReaction}</p>
                    <div className="wa-clue-unlock">PETUNJUK CHAT: {activeReply.revealsClue}</div>
                  </div>
                )}
              </>
            )}

            {isProcessed && (
              <div className="wa-quick-replies">
                <span className="wa-quick-lbl">TES BALAS CHAT (PANCING REAKSI PENGIRIM):</span>
                <div className="wa-quick-grid">
                  {chatScript.replyOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`wa-reply-chip ${selectedReplyId === opt.id ? "active" : ""}`}
                      onClick={() => handleSelectReply(opt.id)}
                    >
                      “{opt.playerText}”
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="station-jump-row">
              {(item.fileLab || news) && (
                <button type="button" className="jump-btn" onClick={() => onJumpStation("file")}>
                  {news
                    ? "SCAN PIKSEL & DETEKTOR AI DI LAPTOP ①"
                    : "BEDAH FILE DI LAPTOP ①"}
                </button>
              )}
              {item.linkQris && (
                <button type="button" className="jump-btn" onClick={() => onJumpStation("link")}>
                  {news
                    ? "CEK ARSIP PORTAL & CEKFAKTA DI MONITOR ③"
                    : "PERIKSA LINK/QRIS DI MONITOR ③"}
                </button>
              )}
              {deck && (
                <button
                  type="button"
                  className="jump-btn jump-orange"
                  onClick={() => onJumpStation("audio")}
                >
                  ATUR KENOP / EARPHONE DI RAK AUDIO ④
                </button>
              )}
            </div>

            {stampedVerdict && (
              <div className={`inphone-stamp stamp-${stampedVerdict}`}>
                {item.verdictLabels?.[stampedVerdict] ??
                  (stampedVerdict === "penipu"
                    ? "BLOKIR PENIPU!"
                    : stampedVerdict === "teman-iseng"
                      ? "TEMAN ISENG!"
                      : "AMAN / LANJUT")}
              </div>
            )}
              </div>
            </>
          )}
        </div>

        {/* Bottom Home Gesture Bar */}
        <div className="hw-phone-chin">
          <span className="hw-phone-homebar" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};
