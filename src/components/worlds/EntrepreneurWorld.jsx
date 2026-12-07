import React, { useState, useRef, useEffect } from 'react';
import './EntrepreneurWorld.css';

const EntrepreneurWorld = ({ plane, onWhisper }) => {
  const [expandedId, setExpandedId] = useState('biz-pink-seed');
  const whisperTimerRef = useRef(null);

  const handleToggle = (work) => {
    setExpandedId((prev) => (prev === work.id ? null : work.id));
    if (whisperTimerRef.current) clearTimeout(whisperTimerRef.current);
    if (work.whisper && onWhisper) {
      whisperTimerRef.current = setTimeout(() => {
        onWhisper(work.whisper);
      }, 650);
    }
  };

  useEffect(() => {
    return () => {
      if (whisperTimerRef.current) clearTimeout(whisperTimerRef.current);
    };
  }, []);

  return (
    <section id="entrepreneur" className="world-entrepreneur">
      <div className="world-entrepreneur__inner">
        <header className="world-entrepreneur__head">
          <div className="ent-head-left">
            <span className="ent-num">III</span>
            <h2 className="world-entrepreneur__heading">The Entrepreneur</h2>
          </div>
          <span className="ent-edition">MONOG. 2026</span>
        </header>

        {/* Monumental Daylight Ledger */}
        <div className="monograph-ledger">
          {plane.works.map((work) => {
            const isOpen = expandedId === work.id;

            return (
              <article
                key={work.id}
                className={`monograph-row ${isOpen ? 'is-open' : ''}`}
              >
                <div
                  className="monograph-row__summary"
                  onClick={() => handleToggle(work)}
                  role="button"
                  tabIndex={0}
                  aria-expanded={isOpen}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleToggle(work);
                    }
                  }}
                >
                  <div className="monograph-metric">
                    <span className="monograph-metric__val">{work.metric}</span>
                    <span className="monograph-metric__lbl">{work.metricLabel}</span>
                  </div>

                  <div className="monograph-identity">
                    <h3 className="monograph-title">{work.title}</h3>
                    <span className="monograph-role">{work.role}</span>
                  </div>

                  {/* Subtle Cross-Alter Trace (Composer waveform bleed) */}
                  {work.hasAudioTrace && (
                    <svg
                      viewBox="0 0 120 24"
                      className="audio-trace-bleed"
                      aria-hidden="true"
                    >
                      <path
                        d="M0 12 Q 15 2, 30 12 T 60 12 T 90 12 T 120 12"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1"
                      />
                    </svg>
                  )}
                </div>

                {isOpen && (
                  <div className="monograph-row__fragments">
                    {work.fragments.map((f) => (
                      <div key={f.k} className="fragment-col">
                        <span className="fragment-k">{f.k}</span>
                        <span className="fragment-v">{f.v}</span>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default EntrepreneurWorld;
