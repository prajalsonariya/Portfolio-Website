import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  SkipBack,
  SkipForward,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import motifEngine from '../../utils/audioMotifEngine';
import { PLACEHOLDER_SCORES } from '../../data/scores';
import { prebakeBlur } from '../../utils/prebakeBlur';
import './ComposerWorld.css';

const formatTime = (sec) => {
  if (!sec || !Number.isFinite(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

const ComposerWorld = ({ plane, onWhisper }) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTrackId, setActiveTrackId] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.75);
  const [progress, setProgress] = useState({ currentTime: 0, duration: 0, ratio: 0 });
  const [blurredCovers, setBlurredCovers] = useState({});
  const [isDraggingMouse, setIsDraggingMouse] = useState(false);

  const canvasRef = useRef(null);
  const carouselRef = useRef(null);
  const cardRefs = useRef([]);
  const carouselPhysRef = useRef({
    virtualIdx: 0,
    targetIdx: 0,
    isTouching: false,
    lastInputTime: 0,
    activeSnappedIdx: 0,
  });
  const pageStateRef = useRef({ pairIdx: 0, fadeAlpha: 1 });
  const lineFlexRef = useRef([0, 0, 0, 0, 0]);
  const whisperTimerRef = useRef(null);
  const swipeRef = useRef({ startX: 0, startY: 0, startTarget: 0, isDragging: false, lockedAxis: null });
  const mouseDragRef = useRef({ active: false, startX: 0, startTarget: 0, didDrag: false });

  const works = plane.works || [];
  const total = works.length;
  const selectedTrack = works[selectedIdx] || works[0];
  const isSelectedPlaying = isPlaying && activeTrackId === selectedTrack?.id;
  const activeScore = PLACEHOLDER_SCORES[selectedTrack?.id] || PLACEHOLDER_SCORES['composer-diera'];

  // Pre-bake 64x64 blurred bitmaps once per cover art (zero live GPU blur cost)
  useEffect(() => {
    let cancelled = false;
    works.forEach((work) => {
      if (!work.cover) return;
      prebakeBlur(work.cover).then((dataUrl) => {
        if (!cancelled && dataUrl) {
          setBlurredCovers((prev) =>
            prev[work.id] === dataUrl ? prev : { ...prev, [work.id]: dataUrl }
          );
        }
      });
    });
    return () => {
      cancelled = true;
    };
  }, [works]);

  useEffect(() => {
    return motifEngine.subscribe((state) => {
      setIsPlaying(!!state.activeTrackId);
      setActiveTrackId(state.activeTrackId);
      setIsMuted(state.isMuted);
      setVolume(state.volume);
    });
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      const t = setTimeout(() => setProgress({ currentTime: 0, duration: 0, ratio: 0 }), 0);
      return () => clearTimeout(t);
    }
    const interval = setInterval(() => {
      setProgress(motifEngine.getTrackProgress());
    }, 60);
    return () => clearInterval(interval);
  }, [isPlaying]);

  const scheduleWhisper = useCallback(
    (work) => {
      if (whisperTimerRef.current) clearTimeout(whisperTimerRef.current);
      if (work?.whisper && onWhisper) {
        whisperTimerRef.current = setTimeout(() => {
          onWhisper(work.whisper);
        }, 900);
      }
    },
    [onWhisper]
  );

  useEffect(() => {
    return () => {
      if (whisperTimerRef.current) clearTimeout(whisperTimerRef.current);
    };
  }, []);

  const goPrev = useCallback(() => {
    carouselPhysRef.current.targetIdx -= 1;
    carouselPhysRef.current.lastInputTime = performance.now();
  }, []);

  const goNext = useCallback(() => {
    carouselPhysRef.current.targetIdx += 1;
    carouselPhysRef.current.lastInputTime = performance.now();
  }, []);

  // 200Hz Continuous Circular 3D Carousel + Horizontal Wheel & Shift+Wheel Support
  useEffect(() => {
    if (isExpanded || total === 0) return;

    const p = carouselPhysRef.current;
    const el = carouselRef.current;

    const handleCarouselWheel = (e) => {
      const isHoriz = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!e.shiftKey && !isHoriz) return;

      e.preventDefault();
      e.stopPropagation();

      let delta = isHoriz ? e.deltaX : e.deltaY;
      if (e.deltaMode === 1) delta *= 32;
      else if (e.deltaMode === 2) delta *= 300;

      // Smoothly advance continuous circular index
      p.targetIdx += delta / 340;
      p.lastInputTime = performance.now();
    };

    if (el) {
      el.addEventListener('wheel', handleCarouselWheel, { passive: false });
    }

    let rafId = null;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Gently settle to nearest card once wheel/touch input pauses
      if (!p.isTouching && now - p.lastInputTime > 120) {
        const nearest = Math.round(p.targetIdx);
        p.targetIdx += (nearest - p.targetIdx) * Math.min(1, 9.5 * dt);
      }

      const alpha = 1 - Math.exp(-(p.isTouching ? 22 : 12) * dt);
      p.virtualIdx += (p.targetIdx - p.virtualIdx) * alpha;

      const isDesktop = window.innerWidth >= 768;

      cardRefs.current.forEach((cardEl, idx) => {
        if (!cardEl) return;
        // Continuous wrapped offset in [-total/2, total/2] so 2 cards fan out on each side
        let diff = (idx - p.virtualIdx) % total;
        if (diff > total / 2) diff -= total;
        if (diff < -total / 2) diff += total;

        const absD = Math.abs(diff);
        const sign = diff === 0 ? 0 : diff > 0 ? 1 : -1;

        // Smooth VisionOS fan: 0 -> center, ±1 -> inner wing, ±2 -> outer wing
        // Rock-solid horizontal rail (0deg rotateZ = zero wiggle) & smooth C∞ rotateY curve
        const tx = sign * (isDesktop ? 64 * Math.pow(absD, 0.78) : 48 * Math.pow(absD, 0.78));
        const tz = -145 * absD;
        const ry = -sign * 54 * (1 - Math.exp(-absD * 1.45));
        const sc = Math.max(0.66, 1 - absD * 0.15);

        // Keep visible cards 100% opaque so behind-cards NEVER bleed through;
        // dim side cards with a solid dark scrim instead.
        const op = absD > 2.25 ? Math.max(0, 1 - (absD - 2.25) * 3.5) : 1;
        const dim = Math.min(0.54, absD * 0.25);

        cardEl.style.transform = `translate3d(${tx.toFixed(2)}%, 0, ${tz.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
        cardEl.style.opacity = op.toFixed(3);
        cardEl.style.setProperty('--card-dim', dim.toFixed(3));
        cardEl.style.filter = 'none';
        cardEl.style.zIndex = String(Math.round(100 - absD * 20));
      });

      const snapped = ((Math.round(p.virtualIdx) % total) + total) % total;
      if (snapped !== p.activeSnappedIdx) {
        p.activeSnappedIdx = snapped;
        setSelectedIdx(snapped);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (el) el.removeEventListener('wheel', handleCarouselWheel);
    };
  }, [isExpanded, total]);

  // Keyboard navigation when in library view
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (isExpanded) {
        if (e.key === 'Escape') setIsExpanded(false);
        return;
      }
      if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isExpanded, goPrev, goNext]);

  // 60fps 2-Bar Living Engraved Sheet Music Engine (runs only when expanded)
  useEffect(() => {
    if (!isExpanded) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId = null;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      ctx.clearRect(0, 0, width, height);

      const liveProg = isSelectedPlaying ? motifEngine.getTrackProgress() : { currentTime: 0 };
      const nowSec = isSelectedPlaying ? liveProg.currentTime : 0;

      const currentBarIdx = Math.min(
        activeScore.measures.length - 1,
        Math.max(0, Math.floor(nowSec / activeScore.barDur))
      );
      const pairIdx = Math.floor(currentBarIdx / 2);

      if (pageStateRef.current.pairIdx !== pairIdx) {
        pageStateRef.current.pairIdx = pairIdx;
        pageStateRef.current.fadeAlpha = 0.08;
      } else if (pageStateRef.current.fadeAlpha < 1) {
        pageStateRef.current.fadeAlpha = Math.min(1, pageStateRef.current.fadeAlpha + 0.075);
      }
      const pageAlpha = pageStateRef.current.fadeAlpha;

      const barA = activeScore.measures[pairIdx * 2];
      const barB = activeScore.measures[pairIdx * 2 + 1] || null;

      const staffTop = height * 0.28;
      const staffBottom = height * 0.72;
      const lineGap = (staffBottom - staffTop) / 4;
      const timeSigW = 22;
      const staffLeft = 2;
      const staffRight = width - 4;
      const barsStartX = staffLeft + timeSigW + 10;
      const barsTotalW = Math.max(40, staffRight - barsStartX);
      const singleBarW = barB ? barsTotalW / 2 : barsTotalW;

      for (let i = 0; i < 5; i++) {
        lineFlexRef.current[i] *= 0.88;
      }

      [barA, barB].filter(Boolean).forEach((bar) => {
        bar.notes.forEach((n) => {
          if (isSelectedPlaying && nowSec >= n.time && nowSec < n.time + 0.12) {
            const lineIdx = Math.max(0, Math.min(4, Math.round(n.staffStep / 2)));
            lineFlexRef.current[lineIdx] = Math.min(2.0, lineFlexRef.current[lineIdx] + 0.42);
          }
        });
      });

      // 1. 5-Line Staff
      for (let i = 0; i < 5; i++) {
        const y = staffTop + i * lineGap;
        const flex = lineFlexRef.current[i];

        ctx.beginPath();
        ctx.moveTo(staffLeft, y);
        if (flex > 0.05) {
          ctx.quadraticCurveTo(staffLeft + (staffRight - staffLeft) * 0.5, y + flex, staffRight, y);
        } else {
          ctx.lineTo(staffRight, y);
        }
        ctx.strokeStyle = `rgba(237, 233, 227, ${(0.22 + flex * 0.12).toFixed(3)})`;
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }

      // 2. Stacked Time Signature
      const [num, den] = activeScore.timeSignature;
      ctx.save();
      ctx.fillStyle = 'rgba(237, 233, 227, 0.55)';
      ctx.font = `500 ${Math.round(lineGap * 2.0)}px "Roxborough CF", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), staffLeft + timeSigW * 0.52, staffTop + lineGap * 1.0);
      ctx.fillText(String(den), staffLeft + timeSigW * 0.52, staffTop + lineGap * 3.0);
      ctx.restore();

      // 3. Measure Barlines & Measure Numbers
      ctx.strokeStyle = 'rgba(237, 233, 227, 0.28)';
      ctx.lineWidth = 0.9;
      if (barB) {
        const midX = barsStartX + singleBarW;
        ctx.beginPath();
        ctx.moveTo(midX, staffTop);
        ctx.lineTo(midX, staffBottom);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(staffRight, staffTop);
      ctx.lineTo(staffRight, staffBottom);
      ctx.stroke();

      ctx.save();
      ctx.globalAlpha = pageAlpha * 0.38;
      ctx.fillStyle = '#ede9e3';
      ctx.font = 'italic 9px "DM Mono", monospace';
      ctx.textAlign = 'left';
      if (barA) ctx.fillText(`m.${barA.barNumber}`, barsStartX + 4, staffTop - 9);
      if (barB) ctx.fillText(`m.${barB.barNumber}`, barsStartX + singleBarW + 8, staffTop - 9);
      ctx.restore();

      // 4. Living Animated Notes
      const drawBarNotes = (bar, barOriginX, barWidth) => {
        if (!bar) return;
        const beamGroups = {};

        bar.notes.forEach((n) => {
          const nx = barOriginX + n.normPos * barWidth;
          const ny = staffTop + (n.staffStep * lineGap) / 2;

          const isActive = isSelectedPlaying && nowSec >= n.time && nowSec < n.time + n.durSec;
          const isPast = isSelectedPlaying && nowSec >= n.time + n.durSec;

          let scale = 1.0;
          let alpha = 0.26;
          let glow = 0;

          if (isActive) {
            const elapsed = nowSec - n.time;
            const popT = Math.min(1, elapsed / 0.16);
            const overshoot = Math.sin(popT * Math.PI) * 0.26;
            scale = 1.06 + overshoot;
            alpha = 1.0;
            glow = 10 * (1 - popT * 0.45);
          } else if (isPast) {
            alpha = 0.62;
          }

          const finalAlpha = alpha * pageAlpha;

          ctx.save();
          ctx.globalAlpha = finalAlpha;
          ctx.fillStyle = '#ede9e3';
          ctx.strokeStyle = '#ede9e3';

          if (n.staffStep >= 10) {
            for (let s = 10; s <= n.staffStep; s += 2) {
              const ly = staffTop + (s * lineGap) / 2;
              ctx.beginPath();
              ctx.moveTo(nx - 6, ly);
              ctx.lineTo(nx + 6, ly);
              ctx.lineWidth = 0.85;
              ctx.stroke();
            }
          } else if (n.staffStep <= -2) {
            for (let s = -2; s >= n.staffStep; s -= 2) {
              const ly = staffTop + (s * lineGap) / 2;
              ctx.beginPath();
              ctx.moveTo(nx - 6, ly);
              ctx.lineTo(nx + 6, ly);
              ctx.lineWidth = 0.85;
              ctx.stroke();
            }
          }

          if (n.accidental) {
            ctx.font = '10.5px Georgia, serif';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(n.accidental, nx - 5.2, ny + 0.5);
          }

          if (glow > 0) {
            ctx.shadowColor = 'rgba(237, 233, 227, 0.85)';
            ctx.shadowBlur = glow;
          }

          ctx.beginPath();
          ctx.ellipse(nx, ny, 3.4 * scale, 2.35 * scale, -0.36, 0, Math.PI * 2);
          if (n.type === 'half') {
            ctx.lineWidth = 1.15 * scale;
            ctx.stroke();
          } else {
            ctx.fill();
          }

          const stemDown = n.staffStep <= 3;
          const stemLen = Math.max(14, lineGap * 2.45);
          const stemX = stemDown ? nx - 2.9 * scale : nx + 2.9 * scale;
          const stemEndY = stemDown ? ny + stemLen : ny - stemLen;

          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.moveTo(stemX, ny);
          ctx.lineTo(stemX, stemEndY);
          ctx.lineWidth = isActive ? 1.15 : 0.95;
          ctx.stroke();

          if (n.beamGroup !== null) {
            if (!beamGroups[n.beamGroup]) beamGroups[n.beamGroup] = [];
            beamGroups[n.beamGroup].push({ x: stemX, y: stemEndY, alpha: finalAlpha });
          }

          ctx.restore();
        });

        Object.values(beamGroups).forEach((pts) => {
          if (pts.length < 2) return;
          const first = pts[0];
          const last = pts[pts.length - 1];
          ctx.save();
          ctx.globalAlpha = Math.max(first.alpha, last.alpha) * 0.9;
          ctx.strokeStyle = '#ede9e3';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(first.x, first.y);
          ctx.lineTo(last.x, last.y);
          ctx.stroke();
          ctx.restore();
        });
      };

      drawBarNotes(barA, barsStartX, singleBarW);
      if (barB) drawBarNotes(barB, barsStartX + singleBarW, singleBarW);

      if (isSelectedPlaying || pageStateRef.current.fadeAlpha < 1) {
        animId = requestAnimationFrame(render);
      }
    };

    const handleResizeAndRedraw = () => {
      resize();
      render();
    };
    window.addEventListener('resize', handleResizeAndRedraw);

    animId = requestAnimationFrame(render);
    return () => {
      window.removeEventListener('resize', handleResizeAndRedraw);
      if (animId) cancelAnimationFrame(animId);
    };
  }, [isExpanded, isSelectedPlaying, activeScore]);

  // Smooth continuous horizontal touch swipe on the 3D gallery (vertical scroll passes through)
  const handleTouchStart = (e) => {
    const t = e.touches[0];
    carouselPhysRef.current.isTouching = true;
    swipeRef.current = {
      startX: t.clientX,
      startY: t.clientY,
      startTarget: carouselPhysRef.current.targetIdx,
      isDragging: true,
      lockedAxis: null,
    };
  };

  const handleTouchMove = (e) => {
    if (!swipeRef.current.isDragging) return;
    const t = e.touches[0];
    const dx = t.clientX - swipeRef.current.startX;
    const dy = t.clientY - swipeRef.current.startY;

    if (!swipeRef.current.lockedAxis) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        swipeRef.current.lockedAxis = 'x';
      } else if (Math.abs(dy) > 10) {
        swipeRef.current.lockedAxis = 'y';
      }
    }

    if (swipeRef.current.lockedAxis === 'x') {
      carouselPhysRef.current.targetIdx = swipeRef.current.startTarget - dx / 220;
      carouselPhysRef.current.lastInputTime = performance.now();
    }
  };

  const handleTouchEnd = () => {
    carouselPhysRef.current.isTouching = false;
    carouselPhysRef.current.lastInputTime = performance.now();
    if (swipeRef.current.lockedAxis === 'x') {
      carouselPhysRef.current.targetIdx = Math.round(carouselPhysRef.current.targetIdx);
    }
    swipeRef.current = { startX: 0, startY: 0, startTarget: 0, isDragging: false, lockedAxis: null };
  };

  // Desktop Mouse Click-and-Hold Horizontal Drag (identical feel to touch swipe)
  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    carouselPhysRef.current.isTouching = true;
    mouseDragRef.current = {
      active: true,
      startX: e.clientX,
      startTarget: carouselPhysRef.current.targetIdx,
      didDrag: false,
    };

    const onMouseMove = (moveEvent) => {
      const m = mouseDragRef.current;
      if (!m.active) return;
      const dx = moveEvent.clientX - m.startX;
      if (!m.didDrag && Math.abs(dx) > 6) {
        m.didDrag = true;
        setIsDraggingMouse(true);
      }
      if (m.didDrag) {
        carouselPhysRef.current.targetIdx = m.startTarget - dx / 240;
        carouselPhysRef.current.lastInputTime = performance.now();
      }
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      carouselPhysRef.current.isTouching = false;
      carouselPhysRef.current.lastInputTime = performance.now();

      const dragged = mouseDragRef.current.didDrag;
      if (dragged) {
        carouselPhysRef.current.targetIdx = Math.round(carouselPhysRef.current.targetIdx);
      }
      mouseDragRef.current.active = false;
      setIsDraggingMouse(false);

      // Clear didDrag after the trailing click event fires
      if (dragged) {
        setTimeout(() => {
          mouseDragRef.current.didDrag = false;
        }, 0);
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const handleTogglePlay = (e) => {
    if (e) e.stopPropagation();
    motifEngine.playTrack(selectedTrack.id, selectedTrack.src);
    scheduleWhisper(selectedTrack);
  };

  const handlePrevTrack = () => {
    const prevIdx = (selectedIdx - 1 + total) % total;
    const track = works[prevIdx];
    setSelectedIdx(prevIdx);
    if (isPlaying && track) {
      motifEngine.playTrack(track.id, track.src);
      scheduleWhisper(track);
    }
  };

  const handleNextTrack = () => {
    const nextIdx = (selectedIdx + 1) % total;
    const track = works[nextIdx];
    setSelectedIdx(nextIdx);
    if (isPlaying && track) {
      motifEngine.playTrack(track.id, track.src);
      scheduleWhisper(track);
    }
  };

  const handleSeek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    if (!isSelectedPlaying) {
      motifEngine.playTrack(selectedTrack.id, selectedTrack.src);
      return;
    }
    motifEngine.seekTrack(ratio);
  };

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    motifEngine.setVolume(val);
    if (isMuted && val > 0) motifEngine.toggleMute();
  };

  return (
    <section id="composer" className="vp-composer">
      {/* Stacked Cross-Fade Ambient Cover-Art Color Aura (Zero Black Flash) */}
      <div className="vp-composer__aura" aria-hidden="true">
        {works.map((work, idx) => (
          <div
            key={work.id}
            className={`vp-composer__aura-layer ${idx === selectedIdx ? 'is-active' : ''}`}
            style={{ backgroundImage: `url("${encodeURI(work.cover)}")` }}
          />
        ))}
      </div>
      <div className="vp-composer__vignette" aria-hidden="true" />

      <div className="vp-composer__inner">
        {/* Desktop Chapter Label */}
        <header className="vp-composer__head">
          <span className="vp-roman">I</span>
          <h2 className="vp-heading">The Composer</h2>
        </header>

        {!isExpanded ? (
          /* ════════════════════════════════════════════════════════════════
             STATE 1: VISION PRO 3D SPATIAL LIBRARY × D3 SMOKED FROSTED GLASS
             ════════════════════════════════════════════════════════════════ */
          <div className="vp-library">
            {/* 3D Perspective Fan Stage */}
            <div
              ref={carouselRef}
              className={`vp-carousel ${isDraggingMouse ? 'is-grabbing' : ''}`}
              onMouseDown={handleMouseDown}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              {works.map((work, idx) => {
                const isCenter = idx === selectedIdx;
                let diff = idx - selectedIdx;
                if (diff > total / 2) diff -= total;
                if (diff < -total / 2) diff += total;
                const scoreMeta = PLACEHOLDER_SCORES[work.id] || PLACEHOLDER_SCORES['composer-diera'];

                return (
                  <article
                    key={work.id}
                    ref={(el) => (cardRefs.current[idx] = el)}
                    className={`vp-card ${isCenter ? 'is-center d3-glass-card' : 'is-side'}`}
                    onClick={() => {
                      if (mouseDragRef.current.didDrag) return;
                      if (isCenter) {
                        setIsExpanded(true);
                        scheduleWhisper(work);
                      } else {
                        carouselPhysRef.current.targetIdx += diff;
                        carouselPhysRef.current.lastInputTime = performance.now();
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={
                      isCenter
                        ? `Open ${work.title} player and sheet music`
                        : `Select ${work.title}`
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (isCenter) setIsExpanded(true);
                        else {
                          carouselPhysRef.current.targetIdx += diff;
                          carouselPhysRef.current.lastInputTime = performance.now();
                        }
                      }
                    }}
                  >
                    {/* 1:1 Uncropped Artwork */}
                    <div className="vp-card__art">
                      <img src={work.cover} alt={work.title} className="vp-card__img" draggable={false} />
                    </div>

                    {/* Starry Night Progressive Blurred-Glass Bottom Overlay (Pre-baked, 0ms GPU blur) */}
                    <div className="vp-card__glass-overlay">
                      {blurredCovers[work.id] && (
                        <img
                          src={blurredCovers[work.id]}
                          alt=""
                          aria-hidden="true"
                          className="vp-card__blur-bg"
                          draggable={false}
                        />
                      )}
                      <div className="vp-card__glass-tint" aria-hidden="true" />
                      <div className="vp-card__glass-content">
                        <div className="vp-card__title-row">
                          <h3 className="vp-card__title">{work.title}</h3>
                          <span className="vp-card__year">{work.year}</span>
                        </div>
                        <p className="vp-card__sub">
                          {work.mood} · {scoreMeta.keyLabel}
                        </p>
                      </div>
                    </div>

                    {/* Solid Depth Dimmer Scrim (Prevents Behind-Card Ghosting) */}
                    <div className="vp-card__dim" aria-hidden="true" />
                  </article>
                );
              })}
            </div>

            {/* Floating D3 Smoked-Glass Bottom Capsule (Inspired by Starry Night) */}
            <div className="vp-capsule d3-glass-capsule">
              <button
                type="button"
                className="vp-capsule__nav"
                onClick={goPrev}
                aria-label="Previous composition"
              >
                <ChevronLeft size={16} />
              </button>

              <div
                className="vp-capsule__center"
                onClick={() => setIsExpanded(true)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setIsExpanded(true);
                  }
                }}
              >
                <img
                  src={selectedTrack.cover}
                  alt={selectedTrack.title}
                  className="vp-capsule__thumb"
                />
                <div className="vp-capsule__meta">
                  <span className="vp-capsule__title">{selectedTrack.title}</span>
                  <span className="vp-capsule__spec">
                    {activeScore.keyLabel} · {selectedTrack.duration}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className={`vp-capsule__play ${isSelectedPlaying ? 'is-playing' : ''}`}
                onClick={handleTogglePlay}
                aria-label={isSelectedPlaying ? `Pause ${selectedTrack.title}` : `Play ${selectedTrack.title}`}
              >
                {isSelectedPlaying ? <Pause size={14} /> : <Play size={14} style={{ marginLeft: '1px' }} />}
              </button>

              <button
                type="button"
                className="vp-capsule__nav"
                onClick={goNext}
                aria-label="Next composition"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Minimal Pagination Dots */}
            <div className="vp-dots" aria-hidden="true">
              {works.map((w, idx) => (
                <span key={w.id} className={`vp-dot ${idx === selectedIdx ? 'is-active' : ''}`} />
              ))}
            </div>
          </div>
        ) : (
          /* ════════════════════════════════════════════════════════════════
             STATE 2: EXPANDED D3 SMOKED-GLASS STUDIO PLAYER & 2-BAR SCORE
             ════════════════════════════════════════════════════════════════ */
          <div className="vp-studio d3-glass-studio">
            <div className="vp-studio__top">
              <button
                type="button"
                className="vp-studio__back"
                onClick={() => setIsExpanded(false)}
                aria-label="Back to 3D music library"
              >
                <ChevronLeft size={16} />
                <span>Library</span>
              </button>

              <span className="vp-studio__badge">
                {activeScore.keyLabel} · {activeScore.bpm} BPM · {activeScore.timeSignature[0]}/
                {activeScore.timeSignature[1]}
              </span>
            </div>

            <div className="vp-studio__grid">
              {/* Square Cover Art */}
              <div
                className={`vp-studio__art ${isSelectedPlaying ? 'is-playing' : ''}`}
                onClick={handleTogglePlay}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleTogglePlay();
                  }
                }}
              >
                <img
                  key={selectedTrack.id}
                  src={selectedTrack.cover}
                  alt={selectedTrack.title}
                  className="vp-studio__img"
                />
              </div>

              {/* Right Console: Title + 2-Bar Living Sheet Music + Scrub + Transport */}
              <div className="vp-studio__console">
                <div className="vp-studio__meta">
                  <h3 className="vp-studio__title">{selectedTrack.title}</h3>
                  <span className="vp-studio__mood">{selectedTrack.mood}</span>
                </div>

                {/* 2-Bar Living Engraved Sheet Music */}
                <div className="composer-staff-wrap">
                  <span className="composer-treble-clef" aria-hidden="true">
                    𝄞
                  </span>
                  <div className="composer-score-stage">
                    <canvas ref={canvasRef} className="composer-strings-canvas" />
                  </div>
                </div>

                {/* Scrub Timeline */}
                <div className="ln-timeline">
                  <div
                    className="ln-scrub"
                    onClick={handleSeek}
                    role="slider"
                    aria-label={`${selectedTrack.title} progress`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(progress.ratio * 100)}
                    tabIndex={0}
                  >
                    <div
                      className="ln-scrub__fill"
                      style={{ width: `${isSelectedPlaying ? progress.ratio * 100 : 0}%` }}
                    />
                  </div>
                  <div className="ln-timestamps">
                    <span>{isSelectedPlaying ? formatTime(progress.currentTime) : '0:00'}</span>
                    <span>{selectedTrack.duration}</span>
                  </div>
                </div>

                {/* Transport Controls + Volume */}
                <div className="ln-controls-bar">
                  <div className="ln-transport">
                    <button
                      type="button"
                      className="ln-ctrl-btn"
                      onClick={handlePrevTrack}
                      aria-label="Previous track"
                    >
                      <SkipBack size={17} />
                    </button>
                    <button
                      type="button"
                      className="ln-ctrl-btn"
                      onClick={() => motifEngine.skipBy(-5)}
                      aria-label="Rewind 5 seconds"
                    >
                      <RotateCcw size={17} />
                    </button>
                    <button
                      type="button"
                      className={`ln-play-circle ${isSelectedPlaying ? 'is-playing' : ''}`}
                      onClick={handleTogglePlay}
                      aria-label={isSelectedPlaying ? 'Pause' : 'Play'}
                    >
                      {isSelectedPlaying ? (
                        <Pause size={21} />
                      ) : (
                        <Play size={21} style={{ marginLeft: '2px' }} />
                      )}
                    </button>
                    <button
                      type="button"
                      className="ln-ctrl-btn"
                      onClick={() => motifEngine.skipBy(5)}
                      aria-label="Forward 5 seconds"
                    >
                      <RotateCw size={17} />
                    </button>
                    <button
                      type="button"
                      className="ln-ctrl-btn"
                      onClick={handleNextTrack}
                      aria-label="Next track"
                    >
                      <SkipForward size={17} />
                    </button>
                  </div>

                  <div className="ln-volume">
                    <button
                      type="button"
                      className="ln-ctrl-btn ln-ctrl-btn--sm"
                      onClick={() => motifEngine.toggleMute()}
                      aria-label={isMuted ? 'Unmute' : 'Mute'}
                    >
                      {isMuted || volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
                    </button>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.02"
                      value={isMuted ? 0 : volume}
                      onChange={handleVolumeChange}
                      className="ln-volume__slider"
                      aria-label="Volume"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default ComposerWorld;
