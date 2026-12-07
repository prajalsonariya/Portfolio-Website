import React, { useState, useRef, useEffect } from 'react';
import './ChroniclerWorld.css';

const ChroniclerWorld = ({ plane, onWhisper }) => {
  const [focusedId, setFocusedId] = useState(null);
  const [inViewId, setInViewId] = useState(null);
  const plateRefs = useRef({});
  const whisperTimerRef = useRef(null);

  // Mobile-first center-of-viewport un-blur & reveal
  useEffect(() => {
    const nodes = Object.values(plateRefs.current).filter(Boolean);
    if (!nodes.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('data-plate-id');
            setInViewId(id);
          }
        });
      },
      { rootMargin: '-30% 0px -30% 0px', threshold: 0.1 }
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, [plane.works]);

  const handleEnter = (plate) => {
    setFocusedId(plate.id);
    if (whisperTimerRef.current) clearTimeout(whisperTimerRef.current);
    if (plate.whisper && onWhisper) {
      whisperTimerRef.current = setTimeout(() => {
        onWhisper(plate.whisper);
      }, 650);
    }
  };

  const handleLeave = () => {
    setFocusedId(null);
    if (whisperTimerRef.current) clearTimeout(whisperTimerRef.current);
  };

  useEffect(() => {
    return () => {
      if (whisperTimerRef.current) clearTimeout(whisperTimerRef.current);
    };
  }, []);

  return (
    <section id="chronicler" className="world-chronicler">
      <div className="world-chronicler__inner">
        <header className="world-chronicler__head">
          <span className="chapter-num">IV</span>
          <h2 className="world-chronicler__heading">The Chronicler</h2>
        </header>

        {/* Freeform Asymmetric Monochrome Gallery Wall */}
        <div className="darkroom-wall">
          {plane.works.map((plate, idx) => {
            const isFocused = focusedId === plate.id;
            const isInView = inViewId === plate.id;
            const isDimmed = focusedId && !isFocused;

            return (
              <figure
                key={plate.id}
                ref={(el) => (plateRefs.current[plate.id] = el)}
                data-plate-id={plate.id}
                className={`darkroom-plate darkroom-plate--${idx + 1} ${
                  isFocused ? 'is-focused' : ''
                } ${isInView ? 'is-in-view' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
                onMouseEnter={() => handleEnter(plate)}
                onMouseLeave={handleLeave}
              >
                <div className={`darkroom-plate__frame darkroom-plate__frame--${plate.aspect}`}>
                  <img
                    src={plate.image}
                    alt={plate.title}
                    className="darkroom-plate__img"
                    loading="lazy"
                  />
                </div>

                <figcaption className="darkroom-plate__caption">
                  <div className="caption-top">
                    <span className="caption-title">{plate.title}</span>
                    <span className="caption-year">{plate.year}</span>
                  </div>
                  <p className="caption-line">{plate.line}</p>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ChroniclerWorld;
