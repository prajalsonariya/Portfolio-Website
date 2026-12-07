import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { PERSONALITIES } from '../data/personalities';
import motifEngine from '../utils/audioMotifEngine';
import './WhisperCompass.css';

const ALTER_KEYS = ['composer', 'technologist', 'entrepreneur', 'chronicler'];

const WhisperCompass = ({ activePlaneId, onSwitchPlane }) => {
  const [audioState, setAudioState] = useState(motifEngine.getState());

  useEffect(() => {
    const unsubscribe = motifEngine.subscribe((state) => {
      setAudioState(state);
    });
    return unsubscribe;
  }, []);

  const handleToggleMute = (e) => {
    e.stopPropagation();
    motifEngine.ensureContext();
    motifEngine.toggleMute();
  };

  const isLightAlter = activePlaneId === 'entrepreneur';

  return (
    <nav
      className={`whisper-compass ${isLightAlter ? 'whisper-compass--light' : ''}`}
      aria-label="Alter Whisper Compass"
    >
      <div className="whisper-compass__pill">
        {ALTER_KEYS.map((key) => {
          const alter = PERSONALITIES[key];
          const isActive = activePlaneId === key;

          return (
            <button
              key={key}
              type="button"
              className={`whisper-compass__btn ${isActive ? 'is-active' : ''}`}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                onSwitchPlane(key, false, {
                  x: rect.left + rect.width / 2,
                  y: rect.top + rect.height / 2,
                });
              }}
            >
              <span className="compass-roman">{alter.roman}</span>
              <span className="compass-label">{alter.name.replace('The ', '')}</span>
            </button>
          );
        })}

        <div className="whisper-compass__divider" />

        <button
          type="button"
          className="whisper-compass__audio-toggle"
          onClick={handleToggleMute}
          title={audioState.isMuted ? 'Unmute Audio' : 'Mute Audio'}
          aria-label="Toggle Audio"
        >
          {audioState.isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          <span className="audio-indicator-pulse" />
        </button>
      </div>
    </nav>
  );
};

export default WhisperCompass;
