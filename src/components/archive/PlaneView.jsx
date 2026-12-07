import React, { useState } from 'react';
import DossierCard from './DossierCard';
import './PlaneView.css';

const PlaneView = ({ plane, onReturnToPortal }) => {
  const [filterTag, setFilterTag] = useState('ALL');

  const allTags = ['ALL', ...new Set(plane.dossiers.flatMap((d) => d.tags))];

  const filteredDossiers =
    filterTag === 'ALL'
      ? plane.dossiers
      : plane.dossiers.filter((d) => d.tags.includes(filterTag));

  return (
    <div
      className="plane-view"
      style={{
        '--plane-bg': plane.palette.bg,
        '--plane-surface': plane.palette.surface,
        '--plane-surface-hover': plane.palette.surfaceHover,
        '--plane-ink': plane.palette.ink,
        '--plane-muted': plane.palette.muted,
        '--plane-accent': plane.palette.accent,
        '--plane-accent-soft': plane.palette.accentSoft,
        '--plane-rule': plane.palette.rule,
        '--plane-font-display': plane.palette.fontDisplay,
        '--plane-font-body': plane.palette.fontBody,
        '--plane-font-mono': plane.palette.fontMono,
      }}
    >
      {/* ─── Plane Header Banner ─── */}
      <section className="plane-hero">
        <div className="plane-hero__meta">
          <span className="plane-hero__eyebrow">{plane.eyebrow}</span>
          <span className="plane-hero__roman">{plane.roman}</span>
        </div>

        <h1 className="plane-hero__headline">{plane.headline}</h1>

        <div className="plane-hero__thesis-grid">
          <div className="thesis-primary">
            <span className="thesis-label">CORE THESIS</span>
            <p className="thesis-text">{plane.thesis}</p>
          </div>
          <div className="thesis-secondary">
            <span className="thesis-label">METHODOLOGY</span>
            <p className="thesis-text">{plane.secondaryThesis}</p>
          </div>
        </div>

        {/* Socials & Channels for this plane */}
        <div className="plane-hero__channels">
          <span className="channels-label">CHANNELS:</span>
          <div className="channels-links">
            {plane.socials.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                className="channel-link"
              >
                <span>{s.label}</span> &rarr;
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Proof of Work / Project Ledger ─── */}
      <section className="plane-dossiers" id="dossiers">
        <div className="plane-section-header">
          <div>
            <span className="section-eyebrow">PROOF OF WORK LEDGER</span>
            <h2 className="section-title">Hands-On Projects &amp; Artifacts</h2>
          </div>

          {/* Filter Pills */}
          <div className="dossier-filters">
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`filter-btn ${filterTag === tag ? 'filter-btn--active' : ''}`}
                onClick={() => setFilterTag(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        <div className="dossiers-grid">
          {filteredDossiers.map((dossier, i) => (
            <DossierCard
              key={dossier.id}
              dossier={dossier}
              index={i}
              palette={plane.palette}
            />
          ))}
        </div>
      </section>

      {/* ─── The 4-Pillar Philosophical Approach ─── */}
      <section className="plane-approach" id="approach">
        <div className="plane-section-header">
          <div>
            <span className="section-eyebrow">COGNITIVE FRAMEWORK</span>
            <h2 className="section-title">The Four Operating Pillars</h2>
          </div>
        </div>

        <div className="pillars-grid">
          {plane.pillars.map((pillar) => (
            <div key={pillar.num} className="pillar-card">
              <span className="pillar-num">{pillar.num}</span>
              <h3 className="pillar-title">{pillar.title}</h3>
              <p className="pillar-body">{pillar.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Direct Collaboration / Contact Footer ─── */}
      <section className="plane-contact" id="contact">
        <div className="contact-box">
          <span className="section-eyebrow">COMMUNICATION CHANNEL</span>
          <h2 className="contact-title">Let’s find the sound, code, or venture.</h2>
          <p className="contact-desc">
            Directly exploring projects at the intersection of music, systems, and ventures.
          </p>
          <div className="contact-actions">
            <a
              href="mailto:prajalsonariya2312hp@gmail.com"
              className="contact-btn contact-btn--primary"
            >
              <span>DISCUSS A PROJECT</span> &rarr;
            </a>
            <button
              type="button"
              className="contact-btn contact-btn--portal"
              onClick={onReturnToPortal}
            >
              <span>RETURN TO PORTAL</span> &#8634;
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default PlaneView;
