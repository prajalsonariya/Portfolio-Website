import React, { useState, useEffect, useRef } from 'react';
import { ArrowUpRight, GitBranch } from 'lucide-react';
import './TechnologistWorld.css';

const SchematicDiagram = ({ type }) => {
  if (type === 'mesh') {
    // Rupali Flow: Floor Grid + Offline Sync + AI CA Topology
    return (
      <svg viewBox="0 0 420 180" className="blueprint-svg" aria-hidden="true">
        <line x1="60" y1="90" x2="210" y2="90" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <line x1="210" y1="90" x2="350" y2="45" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <line x1="210" y1="90" x2="350" y2="90" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
        <line x1="210" y1="90" x2="350" y2="135" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <rect x="24" y="72" width="72" height="36" fill="#0b0c0e" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
        <text x="60" y="93" textAnchor="middle" fill="#fff" fontSize="8" fontFamily="DM Mono">FLOOR OS</text>
        <circle cx="210" cy="90" r="22" fill="#0b0c0e" stroke="#ffffff" strokeWidth="1.2" />
        <text x="210" y="93" textAnchor="middle" fill="#fff" fontSize="8" fontFamily="DM Mono">PG CORE</text>
        <rect x="318" y="31" width="74" height="28" fill="#0b0c0e" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
        <text x="355" y="48" textAnchor="middle" fill="rgba(255,255,255,0.65)" fontSize="7.5" fontFamily="DM Mono">IPAD BOOK</text>
        <rect x="318" y="76" width="74" height="28" fill="#0b0c0e" stroke="rgba(255,255,255,0.5)" strokeWidth="1" />
        <text x="355" y="93" textAnchor="middle" fill="#fff" fontSize="7.5" fontFamily="DM Mono">SYSTEM CA</text>
        <rect x="318" y="121" width="74" height="28" fill="#0b0c0e" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
        <text x="355" y="138" textAnchor="middle" fill="rgba(255,255,255,0.65)" fontSize="7.5" fontFamily="DM Mono">TELEMETRY</text>
      </svg>
    );
  }

  if (type === 'pipeline') {
    // Grain Engine: Edge Stream Pipeline
    return (
      <svg viewBox="0 0 420 180" className="blueprint-svg" aria-hidden="true">
        <line x1="40" y1="90" x2="380" y2="90" stroke="rgba(255,255,255,0.25)" strokeWidth="1" strokeDasharray="3 4" />
        {[
          { x: 64, label: 'RAW INGEST' },
          { x: 165, label: 'AVIF EDGE' },
          { x: 266, label: 'WATERMARK' },
          { x: 360, label: 'VAULT' },
        ].map((n, i) => (
          <g key={n.label}>
            <rect
              x={n.x - 36}
              y="70"
              width="72"
              height="40"
              fill="#0b0c0e"
              stroke={i === 1 ? '#ffffff' : 'rgba(255,255,255,0.3)'}
              strokeWidth="1"
            />
            <text x={n.x} y="93" textAnchor="middle" fill="#fff" fontSize="7.5" fontFamily="DM Mono">
              {n.label}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  // Multiplicity Engine: 4-Channel Audio DSP Graph
  return (
    <svg viewBox="0 0 420 180" className="blueprint-svg" aria-hidden="true">
      <path
        d="M 20 90 Q 70 30, 120 90 T 220 90 T 320 90 T 400 90"
        fill="none"
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="1.2"
      />
      <path
        d="M 20 90 Q 70 130, 120 90 T 220 90 T 320 90 T 400 90"
        fill="none"
        stroke="rgba(255,255,255,0.18)"
        strokeWidth="1"
      />
      <line x1="20" y1="90" x2="400" y2="90" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
      <text x="210" y="156" textAnchor="middle" fill="rgba(255,255,255,0.45)" fontSize="7.5" fontFamily="DM Mono">
        PHASE-LOCKED 4-DSP MASTER CLOCK
      </text>
    </svg>
  );
};

const TechnologistWorld = ({ plane, onWhisper }) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const stageRef = useRef(null);
  const coordsTextRef = useRef(null);
  const whisperTimerRef = useRef(null);

  const selected = plane.works[selectedIdx] || plane.works[0];

  // Zero-React-rerender 200Hz crosshair & coordinate update
  const handleMouseMove = (e) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.round(e.clientX - rect.left));
    const y = Math.max(0, Math.round(e.clientY - rect.top));
    el.style.setProperty('--cx', `${x}px`);
    el.style.setProperty('--cy', `${y}px`);
    if (coordsTextRef.current) {
      coordsTextRef.current.textContent = `${String(x).padStart(4, '0')} · ${String(y).padStart(4, '0')}`;
    }
  };

  const handleSelect = (idx) => {
    setSelectedIdx(idx);
    const item = plane.works[idx];
    if (whisperTimerRef.current) clearTimeout(whisperTimerRef.current);
    if (item?.whisper && onWhisper) {
      whisperTimerRef.current = setTimeout(() => {
        onWhisper(item.whisper);
      }, 650);
    }
  };

  useEffect(() => {
    return () => {
      if (whisperTimerRef.current) clearTimeout(whisperTimerRef.current);
    };
  }, []);

  return (
    <section id="technologist" className="world-tech">
      <div className="world-tech__grid">
        {/* Left Rail (35%) */}
        <aside className="tech-rail">
          <div className="tech-rail__top">
            <span className="chapter-num">II</span>
            <h2 className="tech-rail__heading">The Technologist</h2>
          </div>

          <nav className="tech-rail__nav" aria-label="Systems">
            {plane.works.map((work, idx) => {
              const isSelected = idx === selectedIdx;
              return (
                <button
                  key={work.id}
                  type="button"
                  className={`tech-rail__btn ${isSelected ? 'is-active' : ''}`}
                  onClick={() => handleSelect(idx)}
                >
                  <span className="rail-idx">{work.num}</span>
                  <span className="rail-name">{work.title}</span>
                </button>
              );
            })}
          </nav>

          <div className="tech-rail__foot">
            <span className="tech-rail__coords-mini">SYS // 03 NODES</span>
          </div>
        </aside>

        {/* Right Coordinate Stage (65%) */}
        <div
          ref={stageRef}
          className="tech-stage"
          onMouseMove={handleMouseMove}
        >
          {/* Subtle 1px Monochrome Crosshairs */}
          <div className="tech-crosshair tech-crosshair--h" aria-hidden="true" />
          <div className="tech-crosshair tech-crosshair--v" aria-hidden="true" />

          <div className="tech-stage__inner">
            <div className="tech-stage__meta">
              <span className="tech-stage__cat">{selected.category}</span>
              <span ref={coordsTextRef} className="tech-stage__coords">
                0000 · 0000
              </span>
            </div>

            <h3 className="tech-stage__title">{selected.title}</h3>

            {/* Live Architectural Blueprint Panel */}
            <div className="tech-stage__blueprint">
              <SchematicDiagram type={selected.diagram} />
            </div>

            {/* 3 Raw Specs */}
            <div className="tech-stage__specs">
              {selected.specs.map((s) => (
                <div key={s.k} className="tech-spec-line">
                  <span className="spec-k">{s.k}</span>
                  <span className="spec-v">{s.v}</span>
                </div>
              ))}
            </div>

            <div className="tech-stage__actions">
              {selected.repo && (
                <a href={selected.repo} target="_blank" rel="noreferrer" className="tech-action">
                  <GitBranch size={13} /> Repo
                </a>
              )}
              {selected.live && (
                <a
                  href={selected.live}
                  target="_blank"
                  rel="noreferrer"
                  className="tech-action tech-action--solid"
                >
                  Launch <ArrowUpRight size={13} />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TechnologistWorld;
