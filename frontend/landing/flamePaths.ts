// Absolute coordinate pairs only. The orange silhouette continues underneath
// the stationary photo cutout so even the valleys cover the edge.
export const body = `M60 114
C44 114 39 106 30 106 C22 106 23 101 16 98
Q19 98 22 99 C19 90 11 91 12 84
C15 88 17 85 13 81 C6 75 7 71 9 60
C12 72 16 60 13 53 C10 46 11 44 14 40
C13 50 23 44 18 34 Q24 38 20 32
C17 29 16 25 16 22 Q20 26 19 21
C16 18 15 14 15 10 C19 15 25 13 30 18
C25 23 38 25 35 17 Q33 15 34 12
C40 16 42 10 50 17 C43 15 52 24 57 20
Q59 18 58 16 C63 22 68 24 66 17
C70 19 71 26 74 22 Q79 20 75 17
C66 10 57 4 47 12 C56 -2 70 4 77 9
Q81 11 78 6 C84 10 85 11 87 16
Q81 13 86 20 Q90 25 89 10
C94 17 91 22 96 26 Q98 28 97 22
C100 23 100 29 99 34 Q103 31 103 25
Q107 29 109 23 C110 28 114 31 114 37
C110 33 107 46 110 48 Q112 49 112 44
C117 52 108 56 111 62 Q113 64 115 55
C115 64 118 68 112 75 C107 81 111 81 103 87
C99 93 100 95 107 91 C99 104 98 96 90 104
Q91 105 94 104 C84 108 76 114 60 114Z`;

export const ribbons = `M46 108 Q39 106 35 101 L35 103
Q30 102 24 95 L30 96 Q27 94 27 91
C31 98 33 97 32 94 C36 97 36 102 46 108Z
M23 89 Q18 86 17 80 L20 82 C18 77 13 79 11 67
Q14 73 16 73 Q13 67 16 56 L18 60 Q21 60 23 55
C19 62 17 65 19 73 L21 70 Q19 80 23 89Z
M18 53 Q14 50 14 45 Q16 49 18 48 L18 45 Q20 44 23 41Z
M28 41 Q23 38 22 33 L26 35 C24 30 19 26 21 19
Q23 24 28 25 Q25 28 31 30 L30 27
Q35 31 41 30 L37 27 Q44 29 44 26
L43 21 Q47 25 52 24 L56 27
Q49 25 45 31 L47 32 Q39 31 32 34 L33 32
Q29 33 27 30 Q26 35 29 36 L26 36Z
M37 16 L40 20 Q41 17 46 16 Q41 17 37 16Z
M56 22 L61 28 L61 26 Q65 30 70 28 L73 30
Q72 26 68 22 L68 26 L63 23 L64 26Z
M58 6 Q63 7 67 10 L69 10 Q75 13 80 16 L78 11 L76 12 Q70 6 58 6Z
M74 30 C75 25 81 24 80 20 Q82 23 79 27
L82 26 L84 28 Q86 26 85 22 Q88 24 88 29 L91 28
Q93 34 96 32 Q95 36 99 42 L95 39
C98 45 100 44 102 49 L103 45 Q108 51 106 57
C105 48 99 50 95 43 L92 37 L90 39 L89 33
Q86 34 84 30 L83 32 Q79 28 74 30Z
M102 40 Q103 35 106 34 L108 30 Q110 34 108 37 Q105 37 105 43 L104 39Z
M103 72 Q104 65 100 61 L104 62 Q107 60 107 56
C108 61 104 64 109 67 L112 64 Q111 71 107 74 L108 70 L105 68Z
M79 107 Q88 102 88 95 L90 98 Q97 93 96 81
L99 85 Q102 84 104 78 C103 86 98 87 97 93
L100 92 Q98 96 94 98 L97 98 C90 99 88 105 79 107Z
M69 110 Q74 110 76 107 L74 110Z`;

// A constant phase travels toward smaller y. Opposite banks peak half
// a cycle apart. Bake matching Bézier controls once for native SVG morphing.
function wave(path: string, core: boolean) {
  const frames = Array.from({ length: 24 }, (_, i) => {
    const t = (2 * Math.PI * i) / 24;
    return path.replace(/(\d+) (\d+)/g, (_, sx, sy) => {
      const x = Number(sx),
        y = Number(sy);
      const side = Math.tanh((x - 60) / 12);
      const lift = Math.min(1, Math.max(0, (110 - y) / 35));
      const crest = Math.max(0, 1 - y / 23);
      // Let the arch sway as one ribbon while shorter ripples climb the sides.
      const arch =
        Math.max(0, 1 - Math.abs(x - 63) / 27) * Math.max(0, 1 - y / 22);
      const phase = t + y * 0.147 + (x - 60) * 0.009 + side * 1.15;
      const ripple = Math.sin(2 * t + y * 0.24 - side * 1.8);
      const flicker = core ? Math.sin(2 * t + y * 0.22 - x * 0.13) : 0;
      const dx =
        (1.55 + crest) * Math.sin(phase) +
        0.46 * ripple +
        0.52 * flicker +
        4 * arch * Math.sin(t);
      const dy =
        (2.6 - 1.65 * crest) * Math.cos(phase + side) +
        0.65 * ripple +
        0.76 * flicker;
      return (x + lift * dx).toFixed(2) + " " + (y + lift * dy).toFixed(2);
    });
  });
  return [...frames, frames[0]].join(";");
}
export const bodyWave = wave(body, false);
export const ribbonWave = wave(ribbons, true);
