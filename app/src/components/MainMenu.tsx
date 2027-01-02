import React, { useState } from "react";
import type { CaseItem, DifficultyLevel, GameSettings, VerdictType } from "../types";
import { DIFFICULTY_PRESETS } from "../utils/engine";
import { buildCustomCaseItem, type CustomCaseDraft } from "../utils/customCases";
import GlitchText from "./reactbits/GlitchText";

interface MainMenuProps {
  hasSavedRun: boolean;
  savedProgressText?: string;
  settings: GameSettings;
  customCases: CaseItem[];
  onAddCustomCase: (newCase: CaseItem) => void;
  onRemoveCustomCase: (caseId: string) => void;
  onUpdateSettings: (next: GameSettings) => void;
  onNewGame: (difficulty: DifficultyLevel) => void;
  onContinue: () => void;
  onExit: () => void;
  onClearSave: () => void;
}

const BASE_URL = import.meta.env?.BASE_URL ?? "/";

const INITIAL_DRAFT: CustomCaseDraft = {
  title: "",
  senderName: "",
  roomContext: "Pos Jaga Malam · Shift Acak",
  messageText: "",
  format: "link",
  attachmentValue: "",
  correctVerdict: "penipu",
  clueNote: "",
};

export const MainMenu: React.FC<MainMenuProps> = ({
  hasSavedRun,
  savedProgressText,
  settings,
  customCases,
  onAddCustomCase,
  onRemoveCustomCase,
  onUpdateSettings,
  onNewGame,
  onContinue,
  onExit,
  onClearSave,
}) => {
  const [panel, setPanel] = useState<"main" | "difficulty" | "settings" | "add-case">("main");
  const [draft, setDraft] = useState<CustomCaseDraft>(INITIAL_DRAFT);
  const [savedToast, setSavedToast] = useState(false);

  const handleCreateCustomCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) return;
    const item = buildCustomCaseItem(draft);
    onAddCustomCase(item);
    setDraft(INITIAL_DRAFT);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <div className="fnaf-menu-stage" role="main" aria-label="Menu Utama TahanTipu 2027">
      <div className="fnaf-menu-backdrop" aria-hidden="true">
        <img
          src={`${BASE_URL}intel/intel-face-cutout.png`}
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

        {panel === "main" && (
          <nav className="fnaf-menu-nav" aria-label="Navigasi Utama">
            <button
              type="button"
              className="fnaf-nav-item primary"
              onClick={() => setPanel("difficulty")}
            >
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
              onClick={() => setPanel("add-case")}
            >
              <span className="fnaf-nav-chev" aria-hidden="true">&gt;&gt;</span>
              <span>Tambah Kasus</span>
            </button>

            <button
              type="button"
              className="fnaf-nav-item"
              onClick={() => setPanel("settings")}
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
        )}

        {panel === "difficulty" && (
          <nav className="fnaf-menu-nav fnaf-diff-list" aria-label="Pilih Tingkat Kesulitan">
            <div className="fnaf-diff-heading">PILIH TINGKAT KESULITAN SHIFT:</div>
            {(["magang", "standar", "siaga"] as DifficultyLevel[]).map((lvl) => {
              const cfg = DIFFICULTY_PRESETS[lvl];
              return (
                <button
                  key={lvl}
                  type="button"
                  className={`fnaf-nav-item fnaf-diff-item ${lvl === "siaga" ? "danger" : lvl === "standar" ? "primary" : ""}`}
                  onClick={() => onNewGame(lvl)}
                >
                  <span className="fnaf-nav-chev" aria-hidden="true">&gt;&gt;</span>
                  <div className="fnaf-diff-text">
                    <span>{cfg.label}</span>
                    <small className="fnaf-diff-desc">{cfg.tagline}</small>
                  </div>
                </button>
              );
            })}
            <button
              type="button"
              className="fnaf-nav-item fnaf-diff-back"
              onClick={() => setPanel("main")}
            >
              <span className="fnaf-nav-chev" aria-hidden="true">&gt;&gt;</span>
              <span>Kembali</span>
            </button>
          </nav>
        )}

        {panel === "add-case" && (
          <section className="menu-settings-box fnaf-settings-clean fnaf-custom-case-box" aria-label="Tambah Kasus Baru">
            <div className="menu-settings-head">
              <h2>TAMBAH KASUS KUSTOM</h2>
              <button
                type="button"
                className="settings-back-btn"
                onClick={() => setPanel("main")}
              >
                KEMBALI
              </button>
            </div>

            <form className="custom-case-form" onSubmit={handleCreateCustomCase}>
              <label className="custom-field">
                <span>Judul Berkas Kasus *</span>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Undangan Maintenance Bank (.APK)"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </label>

              <div className="custom-field-row">
                <label className="custom-field">
                  <span>Pengirim</span>
                  <input
                    type="text"
                    placeholder="Nomor / Nama Kontak"
                    value={draft.senderName}
                    onChange={(e) => setDraft({ ...draft, senderName: e.target.value })}
                  />
                </label>

                <label className="custom-field">
                  <span>Format Perangkat</span>
                  <select
                    value={draft.format}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        format: e.target.value as CustomCaseDraft["format"],
                      })
                    }
                  >
                    <option value="link">Link Phishing / URL</option>
                    <option value="apk">Lampiran File (.APK / .PDF)</option>
                    <option value="qris">QRIS Merchant</option>
                    <option value="audio-sticker">Stiker Audio Prank</option>
                  </select>
                </label>
              </div>

              <label className="custom-field">
                <span>Isi Pesan Chat</span>
                <textarea
                  rows={2}
                  placeholder="Tulis pesan umpan / konteks yang dikirim pengirim..."
                  value={draft.messageText}
                  onChange={(e) => setDraft({ ...draft, messageText: e.target.value })}
                />
              </label>

              <div className="custom-field-row">
                <label className="custom-field">
                  <span>Lampiran / URL / Stiker</span>
                  <input
                    type="text"
                    placeholder="Contoh: https://domain-palsu.xyz"
                    value={draft.attachmentValue}
                    onChange={(e) => setDraft({ ...draft, attachmentValue: e.target.value })}
                  />
                </label>

                <label className="custom-field">
                  <span>Keputusan Benar</span>
                  <select
                    value={draft.correctVerdict}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        correctVerdict: e.target.value as VerdictType,
                      })
                    }
                  >
                    <option value="penipu">BLOKIR PENIPU</option>
                    <option value="teman-iseng">TEMAN ISENG (PRANK)</option>
                    <option value="aman">AMAN / SAH</option>
                  </select>
                </label>
              </div>

              <label className="custom-field">
                <span>Catatan Petunjuk Forensik</span>
                <input
                  type="text"
                  placeholder="Penjelasan singkat hasil temuan yang benar..."
                  value={draft.clueNote}
                  onChange={(e) => setDraft({ ...draft, clueNote: e.target.value })}
                />
              </label>

              <div className="custom-form-actions">
                <button type="submit" className="boot-enter-btn">
                  {savedToast ? "KASUS DITAMBAHKAN KE DECK ✓" : "+ SIMPAN KASUS KE PERMAINAN"}
                </button>
              </div>
            </form>

            {customCases.length > 0 && (
              <div className="custom-cases-list">
                <div className="custom-list-title">Daftar Berkas Tambahan:</div>
                {customCases.map((c) => (
                  <div key={c.id} className="custom-case-item">
                    <div>
                      <strong>{c.title}</strong>
                      <span>{c.senderName} · {c.format.toUpperCase()}</span>
                    </div>
                    <button
                      type="button"
                      className="custom-del-btn"
                      onClick={() => onRemoveCustomCase(c.id)}
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {panel === "settings" && (
          <section className="menu-settings-box fnaf-settings-clean" aria-label="Pengaturan Game">
            <div className="menu-settings-head">
              <h2>SETTINGS</h2>
              <button
                type="button"
                className="settings-back-btn"
                onClick={() => setPanel("main")}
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
