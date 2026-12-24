import { useEffect, useRef } from "react";

function paint(c: HTMLCanvasElement, n: boolean) {
  const g = c.getContext("2d")!,
    w = n ? 2000 : 1100,
    h = 1200;
  c.width = w;
  c.height = h;
  let seed = 813;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function oval(
    x: number,
    y: number,
    a: number,
    b: number,
    color: string,
    t = 0,
  ) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, a, b, t, 0, 7);
    g.fill();
  }
  function line(
    x: number,
    y: number,
    u: number,
    v: number,
    color: string,
    d = 1,
  ) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.strokeStyle = color;
    g.lineWidth = d;
    g.stroke();
  }
  const sky = g.createLinearGradient(0, 0, 0, h);
  (n
    ? ["#080f28", "#202e56", "#58669c", "#edb5b4", "#394e80", "#0a1631"]
    : ["#e2dfbf", "#faf1d3", "#f6e3b8", "#96ae99", "#42665a", "#184539"]
  ).forEach((v, i) => sky.addColorStop(i / 5, v));
  g.save();
  if (!n) {
    g.beginPath();
    g.roundRect(140, 45, 820, 1060, [410, 410, 6, 6]);
    g.clip();
  }
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  if (n) {
    for (let i = 0; i < 1800; i++) {
      const x = w * r(),
        y = r() * 650,
        a = r() ** 5 * 1.7 + 0.3;
      oval(x, y, a, a, "#fffbeb99");
      if (r() < 0.018) {
        line(x - 6, y, x + 6, y, "#ffffff99");
        line(x, y - 7, x, y + 7, "#ffffff99");
      }
    }
  } else {
    oval(590, 385, 128, 128, "#d99547");
    for (let i = 0; i < 8; i++) {
      let x = 240 + r() * 310,
        y = 200 + r() * 155,
        s = r() * 18 + 6;
      g.beginPath();
      g.moveTo(x - s, y - 6);
      g.quadraticCurveTo(x, y - 5, x, y + 4);
      g.quadraticCurveTo(x + 2, y - 3, x + s, y - 10);
      g.strokeStyle = "#304936";
      g.lineWidth = 3;
      g.stroke();
    }
  }
  const colors = n
    ? ["#81799a", "#5e618b", "#404d78", "#293960", "#15264a", "#09162f"]
    : ["#bab78c", "#92a47f", "#688975", "#466f5e", "#254f43", "#12382e"];
  for (let k = 0; k < 6; k++) {
    let drift = 0;
    for (let x = 0; x < w; x++) {
      const edge = Math.abs(x / w - 0.5) * 2;
      drift = drift * 0.985 + r() * 4 - 2;
      const y =
        (n ? 725 : 560) +
        k * 72 -
        edge ** 1.4 * (n ? 285 : 210) +
        Math.sin(x / 115 + 4 * k) * 43 +
        Math.sin(x / 44 + k) * 9 +
        drift;
      const col = colors[k];
      g.fillStyle = col;
      g.fillRect(x, y, 1, n ? Math.max(0, 830 + k * 55 - y) : h - y);
      if (k >= 2 && r() < 0.35) {
        const size = (r() + 0.15) * (k - 1) ** 2 * (n ? 7 : 4);
        for (let b = 0; b < size; b += 2) {
          const d = b * (0.04 + r() * 0.2);
          line(x - d, y - size + b + 3, x + d, y - size + b, col, 3);
        }
      }
      if (!n) for (let j = 0; j < 42; j++) g.fillRect(x, y - r() * 7, 1, 1);
    }
  }
  if (n) {
    for (let i = 0; i < 3400; i++) {
      let y = 820 + r() * 380,
        x = 1000 + (r() - 0.5) * (y - 790) * 1.1;
      if (x > 650 && x < 1350)
        line(
          x,
          y,
          x + r() * 42,
          y,
          Math.abs(x - 1000) < r() * 75 ? "#ffdda74d" : "#adaee126",
          r() * 3,
        );
    }
  } else {
    for (let j = 0; j < 8; j++) {
      let x = 720 + j * 35,
        y = 780 + j * 6,
        s = 95 + r() * 200;
      line(x, y, x, y - s, "#193d2c", 5);
      for (let i = 0; i < 650; i++) {
        let q = r();
        oval(
          x + (r() - 0.5) * 34 * Math.sin(q * 3),
          y - s * q,
          4,
          11,
          r() < 0.8 ? "#133d32" : "#365439",
        );
      }
    }
  }
  g.restore();
  if (!n) {
    // Foreground olive branches
    for (const [sx, sy, dx, dy] of [
      [370, 1160, -240, -620],
      [288, 1080, -130, -255],
      [814, 1160, 165, -425],
      [866, 1060, 70, -215],
    ]) {
      for (let i = 0; i < 110; i++) {
        const f = i / 110,
          x = sx + dx * (2 * f - f * f),
          y = sy + dy * f;
        line(
          x,
          y,
          sx + dx * (2 * (f + 0.011) - (f + 0.011) ** 2),
          sy + dy * (f + 0.011),
          "#1c4334",
          6 - 4 * f,
        );
        if (i % 7 === 0 && i > 10) {
          let t =
              (i % 2 ? -0.8 : 0.4) * Math.sign(dx) -
              1.56 +
              Math.sign(dx) * 0.55,
            L = 36 + r() * 28;
          let u = Math.cos(t) * L,
            v = Math.sin(t) * L;
          oval(
            x + u,
            y + v,
            L,
            11 + r() * 8,
            r() < 0.45 ? "#214738" : "#496445",
            t,
          );
          line(x, y, x + u * 1.95, y + v * 1.95, "#bfc499", 1.6);
          if (i % 3 === 0) oval(x - u * 0.25, y - 21, 11, 17, "#ba7c30", 0.4);
        }
      }
    }
  }
  const frame = g.getImageData(0, 0, w, h),
    a = frame.data;
  for (let i = 0; i < a.length; i += 4) {
    const d = (r() - 0.5) * (n ? 13 : 46);
    for (let j = 0; j < 3; j++) a[i + j] += d;
  }
  g.putImageData(frame, 0, 0);
}
export function Landscape({ night }: { night: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => paint(ref.current!, night), [night]);
  return <canvas className="land" ref={ref} aria-hidden="true" />;
}
export function Wave({ step }: { step: number }) {
  return (
    <svg viewBox="-270 -270 540 540" className="wave" aria-hidden="true">
      {Array.from({ length: 200 }, (_, i) => {
        const a = (i * Math.PI) / 100,
          s = Math.sin(a * 3 + step * 1.8),
          t = Math.cos(a * 5 - step);
        return (
          <ellipse
            key={i}
            rx={78 + s * 20 + t * 11}
            ry={27 + s * 13}
            cx={155 + t * 13}
            cy={s * 22}
            fill="none"
            stroke={i < 90 ? "#058670" : "#123e31"}
            strokeWidth="1.15"
            transform={`rotate(${i * 1.8}) rotate(${s * 36 + step * 15} 155 0)`}
          />
        );
      })}
    </svg>
  );
}
