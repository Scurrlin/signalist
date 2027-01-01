// The wave is artwork, independent of the price series. Draw once per size so
// browsers can animate the finished layer without replotting thousands of points.
export function drawRibbon(canvas: HTMLCanvasElement, layer: 'hero' | 'veil' | 'banner') {
  const hero = layer === 'hero';
  const veil = layer === 'veil';
  const ctx = canvas.getContext('2d');
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!ctx || !width || !height) return;

  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.scale(ratio, ratio);

  // A repeatable sky keeps the particles in place as a phone's toolbar moves.
  let seed = 31;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gradient = ctx.createLinearGradient(0, 0, width, 0);
  ['#07bcff', '#277eff', '#797aff', '#a251ff', '#f184ff'].forEach((color, i) =>
    gradient.addColorStop(i / 4, color)
  );
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = ctx.strokeStyle = gradient;

  const peak = (x: number, center: number, spread: number) => Math.exp(-(((x - center) / spread) ** 2));
  // Each family of filaments fans out from a bright crest, then turns
  // through the other family where the two waves cross.
  const y = (x: number, t: number) => {
    const left = peak(x, 0.19 + 0.1 * t, 0.2 + 0.1 * t);
    const right = peak(x, 0.785 - t * 0.04, 0.174 + 0.09 * t);
    if (veil) {
      return 0.82 - 0.23 * x + 0.069 * Math.sin(x * 11 + 0.3 + t * 3.4) + t * 0.12;
    }
    if (!hero) {
      const fold = peak(x, 0.5, 0.11);
      return 0.59 - (0.27 - t * 0.57) * left - (0.39 - t * 0.67) * right + (0.1 - t * 0.18) * fold
        + 0.035 * Math.sin(x * 12 + t * 1.8);
    }
    return 0.7 + 0.12 * t - (0.28 - 0.22 * t) * left - (0.51 - 0.25 * t) * right
      + 0.025 * Math.sin(14 * x + 4 * t) + 0.05 * Math.cos(8 * x + t * 2);
  };

  const count = hero ? 84 : 56;
  for (let i = 0; i < count; i++) {
    const t = (i / count) ** 1.18;
    ctx.globalAlpha = (1 - t) ** 1.12 * (veil ? 0.14 : 0.48) * (0.5 + random() * 0.8);
    ctx.lineWidth = i === 0 ? 1.25 : 0.72;
    ctx.beginPath();
    for (let j = 0; j <= 240; j++) {
      const x = j / 240;
      ctx.lineTo(x * width, y(x, t) * height);
    }
    ctx.stroke();
    if (i === 0) {
      ctx.save();
      ctx.globalAlpha = veil ? 0.1 : 0.3;
      ctx.shadowBlur = 14 * ratio;
      ctx.shadowColor = '#ae72ff';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }
  }

  const particles = Math.min(hero ? 4200 : 850, Math.round(width * height / 100));
  for (let i = 0; i < particles; i++) {
    const x = random();
    const position = i % 3 ? y(x, random() ** 2) + (random() - 0.5) * 0.13 : random();
    const radius = 0.24 + random() ** 5 * (hero ? 1.12 : 0.8);
    ctx.globalAlpha = random() ** 2 * 0.86;
    ctx.fillStyle = i % 7 === 0 ? '#c2ceff' : gradient;
    ctx.beginPath();
    ctx.arc(x * width, position * height, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}
