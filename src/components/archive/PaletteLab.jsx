import React, { useState } from 'react';
import './PaletteLab.css';

const FLAT_PRESETS = [
  {
    name: 'Swiss International',
    palette: {
      bg: '#090b0e',
      surface: '#12161c',
      ink: '#f5f2ee',
      muted: '#8e9aa5',
      accent: '#2563eb', // International Klein Blue
    },
  },
  {
    name: 'Bauhaus Editorial',
    palette: {
      bg: '#0e0e10',
      surface: '#17171a',
      ink: '#f0ece1',
      muted: '#948f83',
      accent: '#e63946', // Cadmium Red
    },
  },
  {
    name: 'Monolith Negative',
    palette: {
      bg: '#060709',
      surface: '#101216',
      ink: '#f4f6fa',
      muted: '#7b838f',
      accent: '#00e599', // Phosphor Green
    },
  },
  {
    name: 'Analog Celluloid',
    palette: {
      bg: '#11100e',
      surface: '#1c1a17',
      ink: '#f4ece1',
      muted: '#9e9485',
      accent: '#f59e0b', // Amber Ochre
    },
  },
  {
    name: 'Signal Vermilion',
    palette: {
      bg: '#0a0d10',
      surface: '#13181f',
      ink: '#edf2f7',
      muted: '#8291a0',
      accent: '#ff4f00', // International Signal Orange
    },
  },
];

const PaletteLab = ({ activePlane, onApplyPalette, onClose }) => {
  const [currentColors, setCurrentColors] = useState({
    bg: activePlane.palette.bg,
    surface: activePlane.palette.surface,
    ink: activePlane.palette.ink,
    muted: activePlane.palette.muted,
    accent: activePlane.palette.accent,
  });

  const [copied, setCopied] = useState(false);

  const handleColorChange = (key, val) => {
    const updated = { ...currentColors, [key]: val };
    setCurrentColors(updated);
    if (onApplyPalette) onApplyPalette(updated);
  };

  const handleApplyPreset = (preset) => {
    setCurrentColors(preset.palette);
    if (onApplyPalette) onApplyPalette(preset.palette);
  };

  const handleCopyCSS = () => {
    const cssText = `/* 2D Flat Palette for ${activePlane.name} */\n--plane-bg: ${currentColors.bg};\n--plane-surface: ${currentColors.surface};\n--plane-ink: ${currentColors.ink};\n--plane-muted: ${currentColors.muted};\n--plane-accent: ${currentColors.accent};\n--plane-rule: rgba(255, 255, 255, 0.12);`;
    navigator.clipboard.writeText(cssText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="palette-lab-overlay" role="dialog" aria-label="2D Flat Palette Lab">
      <div className="palette-lab">
        <div className="palette-lab__header">
          <div>
            <span className="lab-eyebrow">2D FLAT DESIGN TUNER</span>
            <h3 className="lab-title">Palette Lab: {activePlane.name}</h3>
          </div>
          <button type="button" className="lab-close-btn" onClick={onClose}>
            &times;
          </button>
        </div>

        <p className="lab-desc">
          Test flat color blocking live with zero fake-3D gradients. Tweak individual tokens or click a curated Swiss/Bauhaus preset.
        </p>

        {/* ─── Presets Row ─── */}
        <div className="lab-presets">
          <span className="lab-section-title">FLAT EDITORIAL PRESETS:</span>
          <div className="presets-grid">
            {FLAT_PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                className="preset-btn"
                onClick={() => handleApplyPreset(p)}
              >
                <div className="preset-swatches">
                  <span style={{ background: p.palette.bg }} />
                  <span style={{ background: p.palette.surface }} />
                  <span style={{ background: p.palette.ink }} />
                  <span style={{ background: p.palette.accent }} />
                </div>
                <span className="preset-name">{p.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ─── Custom Color Pickers ─── */}
        <div className="lab-pickers">
          <span className="lab-section-title">FINE-TUNE TOKENS:</span>
          <div className="pickers-grid">
            {Object.entries(currentColors).map(([key, val]) => (
              <label key={key} className="color-picker-item">
                <span className="color-key">{key.toUpperCase()}</span>
                <div className="color-input-wrap">
                  <input
                    type="color"
                    value={val}
                    onChange={(e) => handleColorChange(key, e.target.value)}
                  />
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => handleColorChange(key, e.target.value)}
                    className="color-hex-input"
                  />
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* ─── Footer Action ─── */}
        <div className="lab-footer">
          <button type="button" className="lab-copy-btn" onClick={handleCopyCSS}>
            {copied ? 'COPIED TO CLIPBOARD!' : 'COPY CSS TOKENS'}
          </button>
          <span className="lab-hint">Shortcut: Shift + P to toggle</span>
        </div>
      </div>
    </div>
  );
};

export default PaletteLab;
