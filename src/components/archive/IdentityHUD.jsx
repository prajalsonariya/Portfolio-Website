import React, { useState, useEffect, useRef } from 'react';
import { PERSONALITIES } from '../data/personalities';
import motifEngine from '../utils/audioMotifEngine';
import './IdentityHUD.css';

const personalityList = Object.values(PERSONALITIES);

const IdentityHUD = ({
  activePlaneId,
  onSwitchPlane,
  onReturnToPortal,
  onTogglePaletteLab,
}) => {
  const [audioState, setAudioState] = useState(motifEngine.getState());
  const [freqData, setFreqData] = useState(new Array(16).fill(0.08));
  const rafRef = useRef(null);

  // Subscribe to audio engine updates
  useEffect(() => {
    const unsubscribe = motifEngine.subscribe((state) => {
      setAudioState({ ...state });
    });
    return unsubscribe;
  }, []);

  // Animate 2D flat audio visualizer
  useEffect(() => {
    const updateSpectrum = () => {
      const bars = motifEngine.getFrequencyData(16);
      setFreqData(bars);
      rafRef.current = requestAnimationFrame(updateSpectrum);
    };
    rafRef.current = requestAnimationFrame(updateSpectrum);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const activePlane = PERSONALITIES[activePlaneId] || PERSONALITIES.composer;

  return (
    <aside className="identity-hud" aria-label="Identity Switcher HUD">
      {/* ─── Left: Portal Return ─── */}
      <div className="hud__section hud__section--left">
        <button
          type="button"
          className="hud-btn hud-btn--portal"
          onClick={onReturnToPortal}
          title="Return to 4-Plane Selection Portal"
        >
          <span className="hud-icon">&bull;&bull;&bull;</span>
          <span className="hud-label">PORTAL</span>
        </button>
      </div>

      {/* ─── Center: Active Identity & 1-Click Switchers ─── */}
      <div className="hud__section hud__section--center">
        <div className="hud__active-tag">
          <span className="active-dot" style={{ background: activePlane.palette.accent }} />
          <span className="active-text">
            {activePlane.index} // {activePlane.name.toUpperCase()}
          </span>
        </div>

        <nav className="hud__switches" aria-label="Quick Switch Alters">
          {personalityList.map((plane) => {
            const isActive = plane.id === activePlaneId;
            return (
              <button
                key={plane.id}
                type="button"
                className={`hud-switch-btn ${isActive ? 'hud-switch-btn--active' : ''}`}
                style={{
                  '--accent': plane.palette.accent,
                }}
                onClick={() => onSwitchPlane(plane.id)}
                title={`Switch to ${plane.name}`}
              >
                <span className="switch-idx">{plane.index}</span>
                <span className="switch-name">{plane.name.replace('The ', '')}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* ─── Right: 2D Flat Visualizer & Sound Controls ─── */}
      <div className="hud__section hud__section--right">
        {/* Real-time Web Audio Visualizer */}
        <div className="hud__visualizer" title="Real-time Motif Audio Spectrum">
          {freqData.map((val, idx) => (
            <div
              key={idx}
              className="spectrum-bar"
              style={{
                height: `${Math.max(12, val * 100)}%`,
                background: audioState.isMuted
                  ? 'rgba(255,255,255,0.1)'
                  : activePlane.palette.accent,
              }}
            />
          ))}
        </div>

        {/* Mute Toggle */}
        <button
          type="button"
          className={`hud-audio-btn ${audioState.isMuted ? 'hud-audio-btn--muted' : ''}`}
          onClick={() => motifEngine.toggleMute()}
          title={audioState.isMuted ? 'Unmute Audio' : 'Mute Audio'}
        >
          {audioState.isMuted ? 'SOUND: OFF' : 'SOUND: ON'}
        </button>

        {/* Palette Lab Shortcut */}
        <button
          type="button"
          className="hud-palette-btn"
          onClick={onTogglePaletteLab}
          title="Open 2D Flat Palette Tuner (Shift+P)"
        >
          [PALETTE]
        </button>
      </div>
    </aside>
  );
};

export default IdentityHUD;
