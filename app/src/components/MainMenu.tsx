import React, { useState } from "react";
import type { GameSettings } from "../types";
import GlitchText from "./reactbits/GlitchText";

interface MainMenuProps {
  hasSavedRun: boolean;
  savedProgressText?: string;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onNewGame: () => void;
  onContinue: () => void;
  onExit: () => void;
  onClearSave: () => void;
}

const BASE_URL = import.meta.env?.BASE_URL ?? "/";

export const MainMenu: React.FC<MainMenuProps> = ({
  hasSavedRun,
  savedProgressText,
  settings,
  onUpdateSettings,
  onNewGame,
  onContinue,
  onExit,
  onClearSave,
}) => {
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div className="menu-stage" role="main" aria-label="Menu Utama TahanTipu 2027">
      <div className="menu-scanlines" aria-hidden="true" />
      <div className="menu-spotlight" aria-hidden="true" />

      <div className="menu-grid">
        {/* Left Title & Horror Briefing */}
        <section className="menu-left-panel">
          <div className="menu-brand-lockup">
            <img
              className="menu-logo-img"
              src={`${BASE_URL}logo-tahantipu.svg`}
              alt="Logo TahanTipu 2027"
            />
            <div>
              <span className="menu-eyebrow">KRISIS SIBER NASIONAL 2026 → 2027</span>
              <h1 className="menu-title">
                <GlitchText
                  mode="slices"
                  intensity={0.45}
                  speed={1.2}
                  flicker={false}
                  color="#FAF7F2"
                >
                  TAHANTIPU 2027
                </GlitchText>
              </h1>
              <p className="menu-tagline">NIGHT SHIFT: POS JAGA FORENSIK &amp; ANTI-PRANK</p>
            </div>
          </div>

          <div className="menu-dossier-card">
            <strong>TAKARAN BRIEFING SATGAS SIBER:</strong>
            <p>
              Indonesia tengah digempur gelombang <b>serangan ransomware 2026</b>, kebocoran server
              layanan publik, deepfake pejabat negara, berita timpaan, hingga teror{" "}
              <b>stiker bersuara berang-berang 100 dB</b>. Kasus yang masuk akan diacak setiap shift!
            </p>
            <ul>
              <li>
                <b>Periksa acak 4 Stasiun Meja:</b> Laptop AI/ELA, Layar HP, Monitor CekFakta &amp; Rak Audio.
              </li>
              <li>
                <b>Waspada Oknum Intel:</b> Beberapa berkas pemerintahan &amp; siber sensitif memicu
                sosok misterius mengintai dari lorong. Pantau <b>CCTV [C]</b>, nyalakan <b>Senter [F/G]</b>,
                matikan <b>Lampu [L]</b>, dan <b>Kunci Pintu [Q/E]</b> sebelum terlambat!
              </li>
            </ul>
          </div>

          {!showSettings ? (
            <nav className="menu-actions" aria-label="Menu Utama Game">
              <button type="button" className="menu-btn menu-btn-primary" onClick={onNewGame}>
                <span>NEW GAME</span>
                <small>Acak dek kasus baru · Mulai Shift 12:00 AM</small>
              </button>

              <button
                type="button"
                className="menu-btn"
                disabled={!hasSavedRun}
                onClick={onContinue}
              >
                <span>CONTINUE</span>
                <small>
                  {hasSavedRun
                    ? savedProgressText || "Lanjutkan shift tersimpan"
                    : "Belum ada progres shift tersimpan"}
                </small>
              </button>

              <button type="button" className="menu-btn" onClick={() => setShowSettings(true)}>
                <span>SETTINGS</span>
                <small>Audio, ambien horor, mode Intel &amp; grafis CRT</small>
              </button>

              <button type="button" className="menu-btn menu-btn-danger" onClick={onExit}>
                <span>EXIT</span>
                <small>Putuskan koneksi dari terminal pos jaga</small>
              </button>
            </nav>
          ) : (
            <section className="menu-settings-box" aria-label="Pengaturan Game">
              <div className="menu-settings-head">
                <h2>SETTINGS TERMINAL</h2>
                <button
                  type="button"
                  className="settings-back-btn"
                  onClick={() => setShowSettings(false)}
                >
                  ← KEMBALI
                </button>
              </div>

              <label className="setting-row">
                <div>
                  <strong>Efek Suara &amp; Stiker Berang-Berang</strong>
                  <span>Aktifkan audio Web Audio API (SFX klik, alarm, dan teriakan meme)</span>
                </div>
                <input
                  type="checkbox"
                  checked={!settings.muted}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, muted: !e.target.checked })
                  }
                />
              </label>

              <label className="setting-row">
                <div>
                  <strong>Musik &amp; Ambien Menegangkan FNAF</strong>
                  <span>Dengung ruang jaga malam, langkah kaki Intel, dan detak jantung</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.ambienceEnabled}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, ambienceEnabled: e.target.checked })
                  }
                />
              </label>

              <label className="setting-row">
                <div>
                  <strong>Mode Horor Intel (Diculik Jika Lalai)</strong>
                  <span>Aktifkan patroli Intel di CCTV, kunci pintu [Q/E], dan bahaya terciduk</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.horrorMode}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, horrorMode: e.target.checked })
                  }
                />
              </label>

              <label className="setting-row">
                <div>
                  <strong>Tekstur Grain &amp; Efek CRT</strong>
                  <span>Menambah nuansa zine forensik &amp; monitor pengawas klasik</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.filmGrain}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, filmGrain: e.target.checked })
                  }
                />
              </label>

              {hasSavedRun && (
                <button
                  type="button"
                  className="settings-reset-btn"
                  onClick={onClearSave}
                >
                  HAPUS DATA SHIFT TERSIMPAN
                </button>
              )}
            </section>
          )}
        </section>

        {/* Right Teaser Visual Panel */}
        <aside className="menu-right-preview" aria-label="Pratinjau Ancaman Shift">
          <div className="menu-cam-tag">● CAM 00 · SIAGA 2026–2027</div>
          <div className="menu-preview-cards">
            <div className="menu-threat-card">
              <img
                src={`${BASE_URL}stickers/meme-beaver-scream.png`}
                alt="Stiker Berang-Berang Teriak 100dB"
              />
              <div>
                <span className="tag-mini orange">PRANK STIKER</span>
                <strong>Berang-Berang 100 dB</strong>
                <p>Putar kenop &le; 20% atau pakai Earphone [H]!</p>
              </div>
            </div>

            <div className="menu-threat-card intel">
              <div className="intel-sil-badge">
                <img
                  src={`${BASE_URL}intel/intel-blurred.jpg`}
                  alt="Sosok Intel Wajah Diblur"
                  className="intel-photo-thumb"
                />
              </div>
              <div>
                <span className="tag-mini red">ANCAMAN POS</span>
                <strong>Pantauan Oknum Intel</strong>
                <p>Kasus pemerintah memicu Intel mendekat. Kunci pintu [Q/E]!</p>
              </div>
            </div>
          </div>

          <div className="menu-controls-legend">
            <strong>TOMBOL CEPAT MEJA POS:</strong>
            <span>[1–4] Stasiun · [C] CCTV · [Q/E] Pintu · [F/G] Senter · [L] Lampu · [H] Headset</span>
          </div>
        </aside>
      </div>
    </div>
  );
};
