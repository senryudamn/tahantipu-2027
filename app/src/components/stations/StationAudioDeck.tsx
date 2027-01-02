import React from "react";
import type { CaseItem, StationId } from "../../types";
import { VuMeter } from "../VuMeter";
import CometDial from "../reactbits/CometDial";
import SquishSwitch from "../reactbits/SquishSwitch";

interface StationAudioDeckProps {
  item: CaseItem;
  hargaDiri: number;
  speakerVolume: number;
  earphoneOn: boolean;
  isProcessed: boolean;
  loadingPct?: number;
  blackoutActive: boolean;
  audioTriggered: boolean;
  safeWhispered: boolean;
  earphoneSaved: boolean;
  onStartProcess: () => void;
  onReturnToDesk?: () => void;
  onVolumeChange: (val: number) => void;
  onToggleEarphone: (on: boolean) => void;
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

export const StationAudioDeck: React.FC<StationAudioDeckProps> = ({
  item,
  hargaDiri,
  speakerVolume,
  earphoneOn,
  isProcessed,
  loadingPct,
  blackoutActive,
  audioTriggered,
  safeWhispered,
  earphoneSaved,
  onStartProcess,
  onReturnToDesk,
  onVolumeChange,
  onToggleEarphone,
  onTriggerAudioTrap,
  onJumpStation,
}) => {
  const deck = item.audioDeck;
  const isAudioSafe = earphoneOn || speakerVolume <= 20;
  const stickerSrc = deck
    ? deck.stickerImage ?? FALLBACK_STICKER_BY_ART[deck.stickerArt]
    : undefined;

  return (
    <div className="hw-pvm-rack">
      {/* Screw-Mounted Studio PVM Enclosure Corners */}
      <span className="rack-screw tl" aria-hidden="true" />
      <span className="rack-screw tr" aria-hidden="true" />
      <span className="rack-screw bl" aria-hidden="true" />
      <span className="rack-screw br" aria-hidden="true" />

      <div className="hw-pvm-topbar">
        <span className="hw-pvm-title">④ RAK AUDIO PVM · MONITOR HARGA DIRI</span>
        <span className={`hw-pvm-status ${blackoutActive ? "hot" : isAudioSafe ? "safe" : "hot"}`}>
          {blackoutActive
            ? "PVM OFFLINE (JEGLEK)"
            : earphoneOn
              ? "HEADSET TERPASANG"
              : speakerVolume <= 20
                ? `SPEAKER SENYAP (${speakerVolume}%)`
                : `SPEAKER TERBUKA (${speakerVolume}%)`}
        </span>
      </div>

      {blackoutActive ? (
        <div className="station-blackout-screen" role="alert">
          <div className="blackout-code">PVM AUDIO OFF // DAYA MATI</div>
          <strong>Rak Audio &amp; Pengukur VU Tidak Aktif</strong>
          <p>Aliran listrik terputus; seluruh kalibrasi audio yang sedang berjalan ter-reset.</p>
          {onReturnToDesk && (
            <button type="button" className="breaker-quick-btn" onClick={onReturnToDesk}>
              KEMBALI KE KURSI &amp; TEKAN SEKRING
            </button>
          )}
        </div>
      ) : (
        <div className="hw-pvm-body">
        {/* Left Broadcast Speaker Grille Louvers */}
        <aside className="hw-pvm-grille" aria-hidden="true">
          <div className="grille-slots">
            {Array.from({ length: 12 }).map((_, idx) => (
              <span key={idx} />
            ))}
          </div>
          <span className="grille-badge">PVM-AUDIO</span>
        </aside>

        {/* Right Hardware Instrument Bay */}
        <div className="hw-pvm-bay">
          <div className="hardware-rack-grid">
            <VuMeter
              hargaDiri={hargaDiri}
              speakerVolume={earphoneOn ? 0 : speakerVolume}
              overload={audioTriggered}
              safeWhisper={safeWhispered}
            />

            <div className="dial-rack-box" aria-label="Kenop Kontrol Volume Speaker">
              <CometDial
                value={speakerVolume}
                min={0}
                max={100}
                step={5}
                unit="%"
                label="SPEAKER VOL"
                accent={isAudioSafe ? "#1E8E54" : "#F2B44B"}
                ink="#FAF7F2"
                size={96}
                thickness={6}
                onChange={onVolumeChange}
              />
              <span className={`dial-hint ${isAudioSafe ? "safe" : ""}`}>
                {earphoneOn
                  ? "EARPHONE AKTIF ✓"
                  : speakerVolume <= 20
                    ? "MODE SENYAP ✓"
                    : "PUTAR <=20% AMAN"}
              </span>
            </div>
          </div>

          {/* Physical 3.5mm Earphone Jack Switch */}
          <div className="earphone-rack-bar dark-jack">
            <div>
              <strong>COLOK EARPHONE / HEADSET [H]</strong>
              <span>
                {earphoneOn
                  ? "Suara masuk ke telinga sendiri — ruangan tetap tenang!"
                  : "Speaker ruangan aktif: hati-hati jika sedang di kafe/kelas."}
              </span>
            </div>
            <SquishSwitch
              checked={earphoneOn}
              onChange={onToggleEarphone}
              trackColor="#374151"
              trackOnColor="#1E8E54"
              width={56}
              height={28}
              ariaLabel="Pasang Earphone"
            />
          </div>

          {!deck ? (
            <div className="hw-pvm-idle">
              <strong>Tidak Ada Media Audio di Kasus Ini</strong>
              <p>Speaker aman. Silakan geser kursimu ke stasiun yang bertanda kuning.</p>
            </div>
          ) : (
            <div className="audio-deck-payload">
              <div className="audio-meta-strip dark-meta">
                <span>
                  TRACK: <strong>{deck.trackName}</strong>
                </span>
                <span className="gain-alert">{deck.rawGainDb}</span>
              </div>

              {!isProcessed ? (
                <div className="station-process-gate">
                  {loadingPct !== undefined ? (
                    <div className="forensic-loading-box" role="progressbar" aria-valuenow={loadingPct} aria-valuemin={0} aria-valuemax={100}>
                      <div className="forensic-loading-meta">
                        <span>MENGANALISIS GAIN dB &amp; SPEKTRUM AUDIO...</span>
                        <strong>{loadingPct}%</strong>
                      </div>
                      <div className="forensic-loading-track">
                        <div className="forensic-loading-fill" style={{ width: `${loadingPct}%` }} />
                      </div>
                    </div>
                  ) : (
                    <button type="button" className="station-process-btn" onClick={onStartProcess}>
                      PROSES KALIBRASI &amp; CEK SPEKTRUM AUDIO
                    </button>
                  )}
                </div>
              ) : (
                !audioTriggered &&
                !safeWhispered && (
                  <button type="button" className="pvm-sticker-deck-btn" onClick={onTriggerAudioTrap}>
                    {stickerSrc && (
                      <img
                        className="pvm-sticker-square"
                        src={stickerSrc}
                        alt={deck.memeCaption}
                      />
                    )}
                    <div className="pvm-sticker-info">
                      <div className="pvm-sticker-caption">{deck.memeCaption}</div>
                      <div className="pvm-sticker-freq">{deck.frequencyNote}</div>
                      <span className="sticker-play-pill">▶ UJI PUTAR ({deck.playLabel})</span>
                    </div>
                  </button>
                )
              )}

              {audioTriggered && (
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

              {safeWhispered && (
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
                          ? "UNTUNG PAKAI EARPHONE! KUPING DENGER, KAFE TETAP AMAN!"
                          : deck.safeWhisperText}
                      </div>
                      <div className="safe-whisper-sub">{deck.safeWhisperContext}</div>
                      <div className="safe-whisper-pill">HARGA DIRI AMAN 100% ✓</div>
                    </div>
                  </div>
                </div>
              )}

              {item.fileLab && (
                <button type="button" className="handoff-btn" onClick={() => onJumpStation("file")}>
                  METODE GANDA: LANJUT BEDAH .APK DI LAPTOP ①
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
};
