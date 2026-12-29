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
    <div className="fnaf-menu-stage" role="main" aria-label="Menu Utama TahanTipu 2027">
      <div className="fnaf-menu-backdrop" aria-hidden="true">
        <img
          src={`${BASE_URL}intel/intel-blurred.jpg`}
          alt=""
          className="fnaf-menu-entity"
        />
        <div className="fnaf-menu-vignette" />
        <div className="fnaf-menu-scanlines" />
      </div>

      <div className="fnaf-menu-content">
        <div className="fnaf-menu-brand">
          <img
            className="fnaf-menu-logo"
            src={`${BASE_URL}logo-tahantipu.svg`}
            alt="Logo TahanTipu 2027"
          />
          <span className="fnaf-menu-sub">NIGHT SHIFT · FORENSIK SIBER</span>
        </div>

        <h1 className="fnaf-menu-title" aria-label="TahanTipu 2027">
          <span className="fnaf-title-line">TAHAN</span>
          <span className="fnaf-title-line">TIPU</span>
          <span className="fnaf-title-year">
            <GlitchText mode="slices" intensity={0.45} speed={1.1} color="#F3DA64">
              2027
            </GlitchText>
          </span>
        </h1>

        {!showSettings ? (
          <nav className="fnaf-menu-nav" aria-label="Navigasi Utama">
            <button type="button" className="fnaf-nav-item primary" onClick={onNewGame}>
              <span className="fnaf-nav-chev" aria-hidden="true">&gt;&gt;</span>
              <span>New Game</span>
            </button>

            <button
              type="button"
              className="fnaf-nav-item"
              disabled={!hasSavedRun}
              onClick={onContinue}
            >
              <span className="fnaf-nav-chev" aria-hidden="true">&gt;&gt;</span>
              <span>Continue</span>
              {hasSavedRun && savedProgressText && (
                <small className="fnaf-nav-meta">{savedProgressText}</small>
              )}
            </button>

            <button
              type="button"
              className="fnaf-nav-item"
              onClick={() => setShowSettings(true)}
            >
              <span className="fnaf-nav-chev" aria-hidden="true">&gt;&gt;</span>
              <span>Settings</span>
            </button>

            <button
              type="button"
              className="fnaf-nav-item danger"
              onClick={onExit}
            >
              <span className="fnaf-nav-chev" aria-hidden="true">&gt;&gt;</span>
              <span>Exit</span>
            </button>
          </nav>
        ) : (
          <section className="menu-settings-box fnaf-settings-clean" aria-label="Pengaturan Game">
            <div className="menu-settings-head">
              <h2>SETTINGS</h2>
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
                <span>SFX meja kerja, pintu besi, alarm &amp; suara meme</span>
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
                <strong>Ambien Ruang Jaga Malam</strong>
                <span>Dengung kipas meja, langkah kaki &amp; ketegangan FNAF</span>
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
                <strong>Mode Horor Intel</strong>
                <span>Oknum Intel mengintai di CCTV &amp; lorong pintu</span>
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
                <strong>Grain &amp; Scanline CRT</strong>
                <span>Tekstur monitor pos pengawas klasik</span>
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
      </div>
    </div>
  );
};
