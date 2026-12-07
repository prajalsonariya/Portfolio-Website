import React, { useState, useEffect, useRef } from 'react';
import { PERSONALITIES } from '../data/personalities';
import motifEngine from '../utils/audioMotifEngine';
import './Portal.css';

const ALTER_KEYS = ['composer', 'technologist', 'entrepreneur', 'chronicler'];

const Portal = ({ onSelectPlane }) => {
  const [activeHover, setActiveHover] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const canvasRef = useRef(null);
  const animFrameRef = useRef(null);
  const stateRef = useRef({
    activeHover: null,
    mousePos: { x: 0, y: 0 },
    stringOffset: 0,
    stringVelocity: 0,
  });

  useEffect(() => {
    stateRef.current.activeHover = activeHover;
    stateRef.current.mousePos = mousePos;
  }, [activeHover, mousePos]);

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const render = () => {
      const { activeHover: currentHover, mousePos: mPos } = stateRef.current;
      ctx.clearRect(0, 0, width, height);

      if (currentHover === 'composer') {
        const centerY = height * 0.5;
        const distY = mPos.y - centerY;
        const target = Math.abs(distY) < 180 ? Math.max(-60, Math.min(60, distY * 0.25)) : 0;
        stateRef.current.stringVelocity += (target - stateRef.current.stringOffset) * 0.12;
        stateRef.current.stringVelocity *= 0.88;
        stateRef.current.stringOffset += stateRef.current.stringVelocity;

        ctx.beginPath();
        ctx.moveTo(0, centerY);
        ctx.quadraticCurveTo(mPos.x || width / 2, centerY + stateRef.current.stringOffset, width, centerY);
        ctx.strokeStyle = 'rgba(237, 233, 227, 0.15)';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (currentHover === 'technologist') {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 1;

        ctx.beginPath();
        ctx.moveTo(0, mPos.y);
        ctx.lineTo(width, mPos.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(mPos.x, 0);
        ctx.lineTo(mPos.x, height);
        ctx.stroke();
      } else if (currentHover === 'chronicler') {
        const radial = ctx.createRadialGradient(mPos.x, mPos.y, 20, mPos.x, mPos.y, 450);
        radial.addColorStop(0, 'rgba(244, 239, 230, 0.04)');
        radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = radial;
        ctx.fillRect(0, 0, width, height);
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const handleSelect = (planeId) => {
    motifEngine.ensureContext();
    const plane = PERSONALITIES[planeId];
    if (plane?.motif?.src) {
      motifEngine.switchPlaneMotif(planeId, plane.motif.src);
    }
    if (onSelectPlane) {
      onSelectPlane(planeId);
    }
  };

  const getPortalClass = () => {
    let base = 'portal-fracture';
    if (activeHover) base += ` portal-fracture--hover-${activeHover}`;
    return base;
  };

  return (
    <div className={getPortalClass()}>
      <canvas ref={canvasRef} className="portal-fracture__canvas" />

      {/* Top Identity Monogram */}
      <header className="portal-fracture__top">
        <span className="portal-fracture__stamp">PS // ARCHIVE</span>
      </header>

      {/* Centerpiece Void */}
      <div className="portal-fracture__center">
        <h1 className="portal-fracture__title">PRAJAL SONARIYA</h1>

        <nav className="portal-fracture__alters" aria-label="Alters">
          {ALTER_KEYS.map((key) => {
            const alter = PERSONALITIES[key];
            const isHovered = activeHover === key;
            const isAnyHovered = activeHover !== null;
            const isDimmed = isAnyHovered && !isHovered;

            return (
              <button
                key={key}
                type="button"
                className={`portal-fracture__alter-btn ${isHovered ? 'is-active' : ''} ${
                  isDimmed ? 'is-dimmed' : ''
                }`}
                onMouseEnter={() => setActiveHover(key)}
                onMouseLeave={() => setActiveHover(null)}
                onClick={() => handleSelect(key)}
              >
                <span className="alter-btn__roman">{alter.roman}</span>
                <span className="alter-btn__name">{alter.name.replace('The ', '')}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Hint */}
      <footer className="portal-fracture__footer">
        <span className="portal-fracture__hint">
          {activeHover ? PERSONALITIES[activeHover].shortFocus : 'Select an alter to front.'}
        </span>
      </footer>
    </div>
  );
};

export default Portal;
