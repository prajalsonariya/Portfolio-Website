import React, { useState } from 'react';
import motifEngine from '../utils/audioMotifEngine';
import './DossierCard.css';

const DossierCard = ({ dossier, index }) => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const handleToggleAudio = () => {
    if (isPlayingAudio) {
      motifEngine.stopDossierTrack();
      setIsPlayingAudio(false);
    } else {
      motifEngine.playDossierTrack(dossier.artifact.src, () => {
        setIsPlayingAudio(false);
      });
      setIsPlayingAudio(true);
    }
  };

  return (
    <article className="dossier-card">
      {/* ─── Card Header Bar ─── */}
      <div className="dossier-card__top">
        <div className="dossier-card__idx">
          <span className="idx-num">[{String(index + 1).padStart(2, '0')}]</span>
          <span className="idx-year">{dossier.year}</span>
        </div>
        <div className="dossier-card__status-wrap">
          <span className="dossier-card__status">{dossier.status}</span>
        </div>
      </div>

      {/* ─── Title & Genre ─── */}
      <div className="dossier-card__title-row">
        <h3 className="dossier-card__title">{dossier.title}</h3>
        <p className="dossier-card__genre">{dossier.genre}</p>
      </div>

      {/* ─── Main 2-Column Body: Artifact & Breakdown ─── */}
      <div className="dossier-card__grid">
        {/* Left: Artifact Showcase */}
        <div className="dossier-card__artifact-col">
          <span className="col-label">PROOF OF WORK / ARTIFACT</span>

          {/* Audio Artifact */}
          {dossier.artifact.type === 'audio' && (
            <div className="artifact-audio">
              {dossier.artifact.cover && (
                <div className="artifact-audio__cover">
                  <img src={dossier.artifact.cover} alt={dossier.title} loading="lazy" />
                </div>
              )}
              <div className="artifact-audio__player">
                <button
                  type="button"
                  className={`audio-play-btn ${isPlayingAudio ? 'audio-play-btn--active' : ''}`}
                  onClick={handleToggleAudio}
                  aria-label={isPlayingAudio ? 'Pause track' : 'Play track'}
                >
                  {isPlayingAudio ? '■ PAUSE' : '▶ PLAY CUE'}
                </button>
                <span className="audio-time">{dossier.artifact.duration}</span>
              </div>
            </div>
          )}

          {/* Code Artifact */}
          {dossier.artifact.type === 'code' && (
            <div className="artifact-code">
              <div className="artifact-code__stats">{dossier.artifact.stats}</div>
              <div className="artifact-code__links">
                {dossier.artifact.repo && (
                  <a
                    href={dossier.artifact.repo}
                    target="_blank"
                    rel="noreferrer"
                    className="artifact-link"
                  >
                    <span>GITHUB REPO</span> &rarr;
                  </a>
                )}
                {dossier.artifact.live && (
                  <a
                    href={dossier.artifact.live}
                    target="_blank"
                    rel="noreferrer"
                    className="artifact-link artifact-link--live"
                  >
                    <span>LIVE SYSTEM</span> &rarr;
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Metric Artifact */}
          {dossier.artifact.type === 'metric' && (
            <div className="artifact-metric">
              {dossier.artifact.metrics.map((m) => (
                <div key={m.label} className="metric-box">
                  <span className="metric-label">{m.label}</span>
                  <span className="metric-val">{m.val}</span>
                </div>
              ))}
            </div>
          )}

          {/* Interactive DSP Artifact */}
          {dossier.artifact.type === 'interactive' && (
            <div className="artifact-interactive">
              <div className="interactive-badge">DSP ENGINE ACTIVE</div>
              <p className="interactive-stats">{dossier.artifact.stats}</p>
            </div>
          )}

          {/* Archival Note Artifact */}
          {dossier.artifact.type === 'note' && (
            <div className="artifact-note">
              <span className="note-quote-mark">&ldquo;</span>
              <p className="note-excerpt">{dossier.artifact.excerpt}</p>
              {dossier.artifact.date && (
                <span className="note-date">ENTRY LOGGED: {dossier.artifact.date}</span>
              )}
            </div>
          )}

          {/* Tags */}
          <div className="dossier-card__tags">
            {dossier.tags.map((t) => (
              <span key={t} className="tag-pill">
                #{t}
              </span>
            ))}
          </div>
        </div>

        {/* Right: Premise, Role & Real-World Outcome */}
        <div className="dossier-card__details-col">
          <div className="detail-block">
            <span className="col-label">THE PREMISE &amp; PROBLEM</span>
            <p className="detail-text">{dossier.premise}</p>
          </div>

          <div className="detail-block">
            <span className="col-label">MY DIRECT ROLE</span>
            <p className="detail-text detail-text--role">{dossier.role}</p>
          </div>

          <div className="detail-block detail-block--outcome">
            <span className="col-label col-label--outcome">REAL-WORLD OUTCOME</span>
            <p className="detail-text detail-text--outcome">{dossier.outcome}</p>
          </div>
        </div>
      </div>
    </article>
  );
};

export default DossierCard;
