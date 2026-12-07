/**
 * MIDI-Ready Score Architecture (Bar-by-Bar Notation Engine)
 *
 * Schema is structured identically to @tonejs/midi output so real .mid / .musicxml
 * exports from Logic Pro / MuseScore can drop in with zero UI changes.
 *
 * staffStep reference (Treble Clef):
 *   -2 = A5 (ledger above)
 *   -1 = G5 (space above)
 *    0 = F5 (top line)
 *    1 = E5 (top space)
 *    2 = D5 (4th line)
 *    3 = C5 (3rd space)
 *    4 = B4 (middle line)
 *    5 = A4 (2nd space)
 *    6 = G4 (2nd line)
 *    7 = F4 (1st space)
 *    8 = E4 (bottom line)
 *    9 = D4 (space below)
 *   10 = C4 (middle C, ledger below)
 */

// Helper to expand repeating musical motif bars across a full track's duration
function buildScore({ bpm, timeSignature, keyLabel, totalSec, motifBars }) {
  const [beatsPerBar] = timeSignature;
  const secPerBeat = 60 / bpm;
  const barDur = beatsPerBar * secPerBeat;
  const totalBars = Math.ceil(totalSec / barDur);
  const measures = [];

  for (let b = 0; b < totalBars; b++) {
    const template = motifBars[b % motifBars.length];
    const startSec = b * barDur;
    const endSec = startSec + barDur;

    const notes = template.map((n, idx) => ({
      id: `b${b}-n${idx}`,
      staffStep: n.step,
      beat: n.beat,
      type: n.type || 'quarter', // 'half' | 'quarter' | 'eighth'
      beamGroup: n.beamGroup ?? null,
      accidental: n.acc || null, // '♯' | '♭' | null
      time: startSec + n.beat * secPerBeat,
      durSec: (n.beats || 1) * secPerBeat,
      normPos: (n.beat + 0.35) / (beatsPerBar + 0.3), // Clean engraved horizontal spacing inside bar
    }));

    measures.push({
      barNumber: b + 1,
      startSec,
      endSec,
      notes,
    });
  }

  return {
    bpm,
    timeSignature,
    keyLabel,
    barDur,
    measures,
  };
}

export const PLACEHOLDER_SCORES = {
  // Die-Ra — D Minor · 4/4 · 92 BPM (Driving, dramatic string motif)
  'composer-diera': buildScore({
    bpm: 92,
    timeSignature: [4, 4],
    keyLabel: 'D MINOR',
    totalSec: 138,
    motifBars: [
      [
        { step: 9, beat: 0, beats: 1, type: 'quarter' },
        { step: 7, beat: 1, beats: 0.5, type: 'eighth', beamGroup: 1 },
        { step: 5, beat: 1.5, beats: 0.5, type: 'eighth', beamGroup: 1 },
        { step: 4, beat: 2, beats: 1, type: 'quarter', acc: '♭' },
        { step: 5, beat: 3, beats: 1, type: 'quarter' },
      ],
      [
        { step: 2, beat: 0, beats: 1.5, type: 'half' },
        { step: 3, beat: 2, beats: 0.5, type: 'eighth', beamGroup: 2, acc: '♯' },
        { step: 2, beat: 2.5, beats: 0.5, type: 'eighth', beamGroup: 2 },
        { step: 5, beat: 3, beats: 1, type: 'quarter' },
      ],
      [
        { step: 7, beat: 0, beats: 0.5, type: 'eighth', beamGroup: 1 },
        { step: 6, beat: 0.5, beats: 0.5, type: 'eighth', beamGroup: 1 },
        { step: 5, beat: 1, beats: 1, type: 'quarter' },
        { step: 1, beat: 2, beats: 1, type: 'quarter' },
        { step: 2, beat: 3, beats: 1, type: 'quarter' },
      ],
      [
        { step: 5, beat: 0, beats: 2, type: 'half' },
        { step: 9, beat: 2, beats: 2, type: 'half' },
      ],
    ],
  }),

  // Love Anthem — A Minor · 3/4 · 74 BPM (Flowing felt-piano waltz)
  'composer-love-anthem': buildScore({
    bpm: 74,
    timeSignature: [3, 4],
    keyLabel: 'A MINOR',
    totalSec: 185,
    motifBars: [
      [
        { step: 5, beat: 0, beats: 1, type: 'quarter' },
        { step: 3, beat: 1, beats: 0.5, type: 'eighth', beamGroup: 1 },
        { step: 1, beat: 1.5, beats: 0.5, type: 'eighth', beamGroup: 1 },
        { step: 2, beat: 2, beats: 1, type: 'quarter' },
      ],
      [
        { step: 3, beat: 0, beats: 2, type: 'half' },
        { step: 4, beat: 2, beats: 1, type: 'quarter' },
      ],
      [
        { step: 6, beat: 0, beats: 1, type: 'quarter', acc: '♯' },
        { step: 5, beat: 1, beats: 1, type: 'quarter' },
        { step: 3, beat: 2, beats: 1, type: 'quarter' },
      ],
      [
        { step: 1, beat: 0, beats: 2, type: 'half' },
        { step: 5, beat: 2, beats: 1, type: 'quarter' },
      ],
    ],
  }),

  // The Headache — E Minor · 4/4 · 66 BPM (Sparse, atmospheric tension)
  'composer-the-headache': buildScore({
    bpm: 66,
    timeSignature: [4, 4],
    keyLabel: 'E MINOR',
    totalSec: 164,
    motifBars: [
      [
        { step: 8, beat: 0, beats: 2, type: 'half' },
        { step: 6, beat: 2, beats: 1, type: 'quarter' },
        { step: 4, beat: 3, beats: 1, type: 'quarter' },
      ],
      [
        { step: 3, beat: 0, beats: 2, type: 'half' },
        { step: 5, beat: 2, beats: 0.5, type: 'eighth', beamGroup: 1 },
        { step: 4, beat: 2.5, beats: 0.5, type: 'eighth', beamGroup: 1 },
        { step: 6, beat: 3, beats: 1, type: 'quarter' },
      ],
      [
        { step: 10, beat: 0, beats: 2, type: 'half' },
        { step: 7, beat: 2, beats: 2, type: 'half', acc: '♯' },
      ],
      [
        { step: 8, beat: 0, beats: 4, type: 'half' },
      ],
    ],
  }),

  // Brightland — G Major · 4/4 · 84 BPM
  'composer-brightland': buildScore({
    bpm: 84,
    timeSignature: [4, 4],
    keyLabel: 'G MAJOR',
    totalSec: 192,
    motifBars: [
      [
        { step: 2, beat: 0, beats: 1, type: 'quarter' },
        { step: 4, beat: 1, beats: 1, type: 'quarter' },
        { step: 6, beat: 2, beats: 1, type: 'quarter' },
        { step: 8, beat: 3, beats: 1, type: 'quarter', acc: '♯' },
      ],
      [
        { step: 9, beat: 0, beats: 2, type: 'half' },
        { step: 6, beat: 2, beats: 2, type: 'half' },
      ],
    ],
  }),

  // Trust Me Mama — C Minor · 4/4 · 78 BPM
  'composer-trust-me-mama': buildScore({
    bpm: 78,
    timeSignature: [4, 4],
    keyLabel: 'C MINOR',
    totalSec: 174,
    motifBars: [
      [
        { step: 0, beat: 0, beats: 1, type: 'quarter' },
        { step: 2, beat: 1, beats: 1, type: 'quarter', acc: '♭' },
        { step: 4, beat: 2, beats: 1, type: 'quarter' },
        { step: 5, beat: 3, beats: 1, type: 'quarter' },
      ],
      [
        { step: 7, beat: 0, beats: 2, type: 'half' },
        { step: 4, beat: 2, beats: 2, type: 'half' },
      ],
    ],
  }),
};
