import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Volume2, VolumeX, ArrowDown } from 'lucide-react';
import { FaInstagram, FaYoutube, FaSpotify, FaLinkedinIn, FaGithub, FaEnvelope } from 'react-icons/fa';
import { SiApplemusic } from 'react-icons/si';
import { PERSONALITIES, ALTER_ORDER } from './data/personalities';
import motifEngine from './utils/audioMotifEngine';
import ComposerWorld from './components/worlds/ComposerWorld';
import TechnologistWorld from './components/worlds/TechnologistWorld';
import EntrepreneurWorld from './components/worlds/EntrepreneurWorld';
import ChroniclerWorld from './components/worlds/ChroniclerWorld';
import './App.css';

// Home screen NFC quick-touch icons (intentionally minimal: Instagram & LinkedIn only)
const HERO_SOCIALS = [
  { label: 'Instagram', href: 'https://www.instagram.com/prajal_sonariya', Icon: FaInstagram },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/prajal-sonariya', Icon: FaLinkedinIn },
];

// Complete social directory in the global footer
const ALL_SOCIALS = [
  { label: 'Instagram', href: 'https://www.instagram.com/prajal_sonariya', Icon: FaInstagram },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/prajal-sonariya', Icon: FaLinkedinIn },
  { label: 'Spotify', href: 'https://open.spotify.com/artist/3J32qUBrFQWVPd6M2XqEWn', Icon: FaSpotify },
  { label: 'Apple Music', href: 'https://music.apple.com/us/artist/prajal-sonariya/1782069169', Icon: SiApplemusic },
  { label: 'YouTube', href: 'https://www.youtube.com/@Poperasity', Icon: FaYoutube },
  { label: 'GitHub', href: 'https://github.com/prajalsonariya', Icon: FaGithub },
  { label: 'Email', href: 'mailto:prajalsonariya2312hp@gmail.com', Icon: FaEnvelope },
];

// Adobe After Effects Graph Editor easing curves (non-mechanical, deliberate feel)
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function App() {
  const [activeAlter, setActiveAlter] = useState('composer');
  const [displayedChapter, setDisplayedChapter] = useState('composer');
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [activeWhisper, setActiveWhisper] = useState(null);

  const heroRef = useRef(null);
  const heroTitleGhostRef = useRef(null);
  const navBrandAnchorRef = useRef(null);
  const flyingBrandRef = useRef(null);
  const mobileChapterRef = useRef(null);
  const brandMetricsRef = useRef(null);
  const whisperTimeoutRef = useRef(null);
  const physicsRef = useRef({
    current: 0,
    target: 0,
    anchors: [],
    isProgrammatic: false,
    isTouching: false,
    lastWheelTime: 0,
  });

  // 200Hz Frame-Rate-Independent Potential-Well Physics Engine
  // + 200fps GPU Hero-to-Header Title Morph (Zero React re-renders)
  useEffect(() => {
    const p = physicsRef.current;
    p.current = window.scrollY;
    p.target = window.scrollY;

    const sectionIds = ['home', ...ALTER_ORDER];

    const applyBrandMorph = (scrollPos) => {
      const el = flyingBrandRef.current;
      const m = brandMetricsRef.current;
      if (!el || !m) return;

      // Synced 1:1 to exact Composer landing coordinate (p = 1.00 right when Page 2 lands!)
      const totalTravel = m.composerTopY || window.innerHeight || 800;
      const p = clamp01(scrollPos / totalTravel);

      // Phase boundaries:
      // 0.00 -> 0.48 : Natural scroll up with hero (dead center, 100% size, zero change)
      // 0.48 -> 0.72 : Smooth vertical catch to exact navCy + gentle shrink (still dead center)
      // 0.72 -> 1.00 : Smooth AE easeInOutCubic horizontal glide -> lands top-left IN SYNC with Page 2
      const yAtHalf = Math.max(m.navCy, m.heroCy - totalTravel * 0.48);
      const midScale = 1 + (m.targetScale - 1) * 0.58;

      let cx = m.heroCx;
      let cy = Math.max(m.navCy, m.heroCy - scrollPos);
      let scale = 1.0;

      if (p > 0.48 && p <= 0.72) {
        const localV = clamp01((p - 0.48) / 0.24);
        const vEase = easeOutQuint(localV);
        const sEase = easeInOutCubic(localV);

        cy = yAtHalf + (m.navCy - yAtHalf) * vEase;
        scale = 1 + (midScale - 1) * sEase;
        cx = m.heroCx;
      } else if (p > 0.72) {
        const localH = clamp01((p - 0.72) / 0.28);
        const hEase = easeInOutCubic(localH);

        cy = m.navCy;
        cx = m.heroCx + (m.navCx - m.heroCx) * hEase;
        scale = midScale + (m.targetScale - midScale) * hEase;
      }

      const tx = cx - m.halfW;
      const ty = cy - m.halfH;

      el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      el.style.pointerEvents = p > 0.85 ? 'auto' : 'none';
      el.style.opacity = '0.96';

      // Fade in the cohesive mobile book-chapter subtitle right as the title docks top-left
      const chapEl = mobileChapterRef.current;
      if (chapEl) {
        const chapOpacity = clamp01((p - 0.84) / 0.16);
        chapEl.style.opacity = chapOpacity.toFixed(3);
        chapEl.style.transform = `translate3d(0, ${((1 - chapOpacity) * 5).toFixed(2)}px, 0)`;
      }
    };

    const measureAnchors = () => {
      const sy = window.scrollY;
      p.anchors = sectionIds
        .map((id) => {
          const el = document.getElementById(id);
          return el ? Math.round(el.getBoundingClientRect().top + sy) : null;
        })
        .filter((v) => v !== null);

      const composerEl = document.getElementById('composer');
      const composerTopY = composerEl
        ? Math.max(300, Math.round(composerEl.getBoundingClientRect().top + sy))
        : window.innerHeight || 800;

      // Measure hero ghost & top-left nav anchor for pixel-accurate GPU FLIP morph
      const ghost = heroTitleGhostRef.current;
      const navAnchor = navBrandAnchorRef.current;
      const flying = flyingBrandRef.current;
      if (ghost && navAnchor && flying) {
        const gRect = ghost.getBoundingClientRect();
        const nRect = navAnchor.getBoundingClientRect();
        const gFont = parseFloat(window.getComputedStyle(ghost).fontSize) || 72;
        const nFont = parseFloat(window.getComputedStyle(navAnchor).fontSize) || 22;

        // Hero ghost's true position when scrollY === 0
        const heroCx = gRect.left + gRect.width / 2;
        const heroCy = gRect.top + sy + gRect.height / 2;

        // Nav anchor's fixed viewport center
        const navCx = nRect.left + nRect.width / 2;
        const navCy = nRect.top + nRect.height / 2;

        brandMetricsRef.current = {
          heroCx,
          heroCy,
          navCx,
          navCy,
          halfW: gRect.width / 2,
          halfH: gRect.height / 2,
          targetScale: nFont / gFont,
          composerTopY,
        };

        applyBrandMorph(sy);
      }
    };

    measureAnchors();
    window.addEventListener('resize', measureAnchors);
    // Re-measure once custom Roxborough CF font & images settle
    const settleTimer = setTimeout(measureAnchors, 450);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measureAnchors);
    }

    const findNearestAnchor = (y) => {
      let nearest = null;
      let minDist = Infinity;
      for (let i = 0; i < p.anchors.length; i++) {
        const d = Math.abs(y - p.anchors[i]);
        if (d < minDist) {
          minDist = d;
          nearest = p.anchors[i];
        }
      }
      return nearest;
    };

    const handleWheel = (e) => {
      // Allow native zoom (Ctrl/Cmd + wheel) and horizontal/Shift+wheel carousels
      if (e.ctrlKey || e.metaKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();

      p.isProgrammatic = false;
      p.lastWheelTime = performance.now();

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const vh = window.innerHeight;
      const wellRadius = vh * 0.22;

      // Normalize wheel delta cleanly across mice (MX Master) & trackpads
      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 32; // Line mode
      else if (e.deltaMode === 2) delta *= vh; // Page mode

      // Weighted escape resistance inside a personality's gravitational well
      let resistance = 1.0;
      const nearest = findNearestAnchor(p.target);
      if (nearest !== null) {
        const d = p.target - nearest;
        const u = Math.abs(d) / wellRadius;
        const isLeaving = d * delta >= 0 || Math.abs(d) < 18;
        if (u < 1 && isLeaving) {
          // Smooth Leica-detent / RDR2 weighted resistance: 0.44x at center -> 1.0x at edge
          resistance = 0.44 + 0.56 * (u * u);
        }
      }

      p.target = Math.max(0, Math.min(maxScroll, p.target + delta * resistance));
    };

    const handleTouchStart = () => {
      p.isTouching = true;
      p.isProgrammatic = false;
    };

    const handleTouchEnd = () => {
      p.isTouching = false;
      p.current = window.scrollY;
      p.target = window.scrollY;
    };

    const handleMouseDown = (e) => {
      // Detect click/drag on the native right-side scrollbar
      if (e.clientX >= document.documentElement.clientWidth - 2) {
        p.isTouching = true;
        p.isProgrammatic = false;
      }
    };

    const handleMouseUp = () => {
      if (p.isTouching) {
        p.isTouching = false;
        p.current = window.scrollY;
        p.target = window.scrollY;
        p.lastWheelTime = performance.now();
        applyBrandMorph(p.current);
      }
    };

    // Keep synced when user drags native scrollbar, swipes on mobile, or uses keyboard arrows
    const handleNativeScroll = () => {
      if (p.isTouching) {
        p.current = window.scrollY;
        p.target = window.scrollY;
        applyBrandMorph(p.current);
      } else if (
        Math.abs(window.scrollY - p.current) > 3 &&
        !p.isProgrammatic &&
        performance.now() - p.lastWheelTime > 80
      ) {
        p.current = window.scrollY;
        p.target = window.scrollY;
        applyBrandMorph(p.current);
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    window.addEventListener('mouseup', handleMouseUp, { passive: true });
    window.addEventListener('scroll', handleNativeScroll, { passive: true });

    let rafId = null;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!p.isTouching) {
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const vh = window.innerHeight;
        const wellRadius = vh * 0.22;

        // Continuous Gaussian gravitational well pull (zero timers, zero sudden snaps!)
        if (!p.isProgrammatic && now - p.lastWheelTime > 70) {
          const nearest = findNearestAnchor(p.target);
          if (nearest !== null) {
            const d = p.target - nearest;
            const u = d / wellRadius;
            if (Math.abs(u) < 1 && Math.abs(d) > 0.3) {
              const pullStrength = Math.exp(-(u * u) * 2.4) * 4.2;
              p.target -= d * Math.min(1, pullStrength * dt);
            }
          }
        }

        p.target = Math.max(0, Math.min(maxScroll, p.target));

        const smoothness = p.isProgrammatic ? 7.5 : 11.5;
        const alpha = 1 - Math.exp(-smoothness * dt);
        const diff = p.target - p.current;

        if (Math.abs(diff) > 0.15) {
          p.current += diff * alpha;
          window.scrollTo(0, p.current);
          applyBrandMorph(p.current);
        } else if (Math.abs(diff) > 0) {
          p.current = p.target;
          window.scrollTo(0, p.current);
          applyBrandMorph(p.current);
          p.isProgrammatic = false;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      clearTimeout(settleTimer);
      window.removeEventListener('resize', measureAnchors);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('scroll', handleNativeScroll);
    };
  }, []);

  // Scroll to hash on initial load if deep-linked
  useEffect(() => {
    const hash = window.location.hash.replace('#', '').toLowerCase();
    if (hash && PERSONALITIES[hash]) {
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) {
          const topY = Math.round(el.getBoundingClientRect().top + window.scrollY);
          physicsRef.current.isProgrammatic = true;
          physicsRef.current.target = topY;
        }
      }, 160);
    }
  }, []);

  // Sync mute state
  useEffect(() => {
    return motifEngine.subscribe((state) => {
      setIsMuted(state.isMuted);
    });
  }, []);

  // Wait until the visitor has safely landed on the new personality, then transition the chapter title a split second later
  useEffect(() => {
    if (displayedChapter === activeAlter) return;

    let timerId = null;
    const checkSettled = () => {
      const p = physicsRef.current;
      const isMoving = p.isTouching || Math.abs(p.target - p.current) > 8;
      if (isMoving) {
        // Still scrolling/gliding — check again shortly so we never switch mid-scroll
        timerId = setTimeout(checkSettled, 120);
      } else {
        // Landed! Pause a crisp split-second beat, then perform the deliberate text transition
        timerId = setTimeout(() => {
          setDisplayedChapter(activeAlter);
        }, 320);
      }
    };

    timerId = setTimeout(checkSettled, 180);
    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [activeAlter, displayedChapter]);

  // Detect active fronting alter via zero-overhead native IntersectionObserver
  useEffect(() => {
    const sections = ALTER_ORDER.map((id) => document.getElementById(id)).filter(Boolean);
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const alterId = entry.target.id;
            setActiveAlter(alterId);
            if (audioUnlocked && PERSONALITIES[alterId]?.motifSrc) {
              motifEngine.switchPlaneMotif(alterId, PERSONALITIES[alterId].motifSrc);
            }
          }
        });
      },
      {
        rootMargin: '-38% 0px -38% 0px',
        threshold: 0,
      }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [audioUnlocked]);

  const scrollToAlter = useCallback((alterId) => {
    const target = document.getElementById(alterId);
    if (!target) return;
    const topY = Math.round(target.getBoundingClientRect().top + window.scrollY);
    physicsRef.current.isProgrammatic = true;
    physicsRef.current.target = topY;
    window.history.replaceState(null, '', `#${alterId}`);
  }, []);

  const scrollToTop = () => {
    physicsRef.current.isProgrammatic = true;
    physicsRef.current.target = 0;
    window.history.replaceState(null, '', window.location.pathname);
  };

  const handleToggleSound = () => {
    motifEngine.ensureContext();
    if (!audioUnlocked) {
      setAudioUnlocked(true);
      const current = PERSONALITIES[activeAlter];
      if (current?.motifSrc) {
        motifEngine.switchPlaneMotif(activeAlter, current.motifSrc);
      }
    } else {
      motifEngine.toggleMute();
    }
  };

  const handleWhisper = useCallback((whisper) => {
    if (!whisper) return;
    setActiveWhisper(whisper);
    if (whisperTimeoutRef.current) clearTimeout(whisperTimeoutRef.current);
    whisperTimeoutRef.current = setTimeout(() => {
      setActiveWhisper(null);
    }, 5200);
  }, []);

  // Zero-React-rerender GPU spotlight tracking on hero
  const handleHeroMove = (e) => {
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty('--spot-x', `${x.toFixed(2)}%`);
    el.style.setProperty('--spot-y', `${y.toFixed(2)}%`);
  };

  const currentAlterObj = PERSONALITIES[activeAlter] || PERSONALITIES.composer;
  const displayedChapterObj = PERSONALITIES[displayedChapter] || PERSONALITIES.composer;
  const isDaylight = activeAlter === 'entrepreneur';

  return (
    <div
      className={`mind-canvas mind-canvas--${activeAlter} ${isDaylight ? 'is-daylight' : ''}`}
      style={{
        '--mind-bg': currentAlterObj.bg,
        '--mind-ink': currentAlterObj.ink,
      }}
    >
      {/* ─── Single Living Brand Title (Morphs from Hero Center -> Top-Left Header) ─── */}
      <button
        ref={flyingBrandRef}
        type="button"
        className="mind-flying-brand"
        onClick={scrollToTop}
        aria-label="Prajal Sonariya — Back to Top"
      >
        Prajal Sonariya
      </button>

      {/* ─── Minimal Fixed Top Anchor ─── */}
      <header className="mind-topbar">
        {/* Cohesive Book-Chapter Lockup (Left Edge Aligned) */}
        <div className="mind-brand-lockup">
          {/* Invisible target anchor so the flying title lands pixel-perfect top-left */}
          <span ref={navBrandAnchorRef} className="mind-brand-anchor" aria-hidden="true">
            Prajal Sonariya
          </span>
          {/* Mobile-Only Cohesive Chapter Subtitle ("Prajal Sonariya / The Composer") */}
          <div ref={mobileChapterRef} className="mind-mobile-chapter-wrap">
            <span
              key={displayedChapter}
              className={`mind-mobile-chapter mind-mobile-chapter--${displayedChapter}`}
            >
              {displayedChapterObj.fullName}
            </span>
          </div>
        </div>

        <div className="mind-topbar__right">
          <span key={displayedChapter} className="mind-fronting-tag">
            {displayedChapterObj.roman} · {displayedChapterObj.name}
          </span>
          <button
            type="button"
            className="mind-sound-btn"
            onClick={handleToggleSound}
            aria-label={audioUnlocked && !isMuted ? 'Mute sound' : 'Enable sound'}
          >
            {audioUnlocked && !isMuted ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
        </div>
      </header>

      {/* ─── Right-Edge Quiet Navigation Spine (Desktop) ─── */}
      <nav className="mind-spine" aria-label="Alters">
        {ALTER_ORDER.map((id) => {
          const item = PERSONALITIES[id];
          const isActive = activeAlter === id;
          return (
            <button
              key={id}
              type="button"
              className={`mind-spine__dot ${isActive ? 'is-active' : ''}`}
              onClick={() => scrollToAlter(id)}
              title={item.fullName}
              aria-label={`Jump to ${item.fullName}`}
            >
              <span className="spine-roman">{item.roman}</span>
              <span className="spine-pip" />
            </button>
          );
        })}
      </nav>

      {/* ─── Opening Breath (Mobile-First NFC Hero) ─── */}
      <section
        id="home"
        ref={heroRef}
        className="mind-opening mind-snap-section"
        onMouseMove={handleHeroMove}
      >
        <div className="mind-opening__bg" aria-hidden="true" />
        <div className="mind-opening__spotlight" aria-hidden="true" />

        <div className="mind-opening__content">
          {/* Invisible layout ghost matching the exact hero title box */}
          <h1 ref={heroTitleGhostRef} className="mind-opening__title mind-opening__title--ghost">
            Prajal Sonariya
          </h1>

          <div className="mind-opening__alters">
            {['composer', 'technologist', 'entrepreneur'].map((id, i, arr) => (
              <React.Fragment key={id}>
                <button
                  type="button"
                  className="opening-alter-link"
                  onClick={() => scrollToAlter(id)}
                >
                  {PERSONALITIES[id].name}
                </button>
                {i < arr.length - 1 && <span className="opening-sep">·</span>}
              </React.Fragment>
            ))}
          </div>

          {/* Subtle Bare NFC Social Icons (Instagram & LinkedIn) */}
          <div className="mind-opening__socials" aria-label="Quick Social Links">
            {HERO_SOCIALS.map((item) => {
              const IconComp = item.Icon;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="opening-social-icon"
                  aria-label={item.label}
                  title={item.label}
                >
                  <IconComp size={16} />
                </a>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          className="mind-opening__scroll"
          onClick={() => scrollToAlter('composer')}
          aria-label="Scroll into Composer"
        >
          <ArrowDown size={16} />
        </button>
      </section>

      {/* ─── Chapter I: The Composer ─── */}
      <ComposerWorld plane={PERSONALITIES.composer} onWhisper={handleWhisper} />

      {/* ─── Chapter II: The Technologist ─── */}
      <TechnologistWorld plane={PERSONALITIES.technologist} onWhisper={handleWhisper} />

      {/* ─── Chapter III: The Entrepreneur (Daylight Bone) ─── */}
      <EntrepreneurWorld plane={PERSONALITIES.entrepreneur} onWhisper={handleWhisper} />

      {/* ─── Chapter IV: The Chronicler (Monochrome Darkroom) ─── */}
      <ChroniclerWorld plane={PERSONALITIES.chronicler} onWhisper={handleWhisper} />

      {/* ─── Clean Global Footer (Complete Social Directory) ─── */}
      <footer className="mind-footer">
        <div className="mind-footer__inner">
          <div className="mind-footer__top">
            <span className="mind-footer__name">Prajal Sonariya</span>
            <div className="mind-footer__socials" aria-label="All Social Links">
              {ALL_SOCIALS.map((item) => {
                const IconComp = item.Icon;
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    target={item.href.startsWith('mailto:') ? undefined : '_blank'}
                    rel={item.href.startsWith('mailto:') ? undefined : 'noreferrer'}
                    className="footer-social-icon"
                    aria-label={item.label}
                    title={item.label}
                  >
                    <IconComp size={18} />
                  </a>
                );
              })}
            </div>
          </div>

          <div className="mind-footer__bottom">
            <span className="mind-footer__copy">© {new Date().getFullYear()} Prajal Sonariya</span>
            <button type="button" className="mind-footer__top-btn" onClick={scrollToTop}>
              Back to Top
            </button>
          </div>
        </div>
      </footer>

      {/* ─── Delayed Internal Crosstalk Whisper ─── */}
      {activeWhisper && (
        <button
          type="button"
          className="mind-whisper"
          onClick={() => {
            scrollToAlter(activeWhisper.alterId);
            setActiveWhisper(null);
          }}
        >
          <span className="mind-whisper__from">{activeWhisper.from}</span>
          <span className="mind-whisper__text">&ldquo;{activeWhisper.text}&rdquo;</span>
        </button>
      )}

      <Analytics />
      <SpeedInsights />
    </div>
  );
}

export default App;
