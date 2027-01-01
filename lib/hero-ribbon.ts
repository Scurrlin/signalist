// A field of moving points in perspective. This layer is decorative, separate
// from the SVG line that represents the fund's estimated price history.
const scenes: Record<string, number[]> = {
  SPY: [171, 203, 254],
  QQQ: [194, 235, 289],
  DIA: [222, 272, 326],
};

const bell = (x: number) => Math.exp(-x * x);
const clamp = (n: number) => Math.max(0, Math.min(n, 1));

export function createRibbon(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const panel = canvas.parentElement!;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0, height = 0, frame = 0, last = 0;
  let visible = false;
  let clock = 0, sweep = 0;
  let palette = scenes.QQQ;
  const hues = [...palette];
  const cursor = { x: 0.5, y: 0.5, strength: 0 };
  const target = { ...cursor };

  // Keep the same particles through resizes, navigation between forms and theme changes.
  let seed = 31;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const stars = Array.from({ length: 1250 }, () => ({
    x: random(), y: random(), depth: random(), size: 0.45 + 1.8 * random() ** 4,
  }));

  function draw(time: number) {
    frame = 0;
    if (!width || !height || !visible || document.hidden) return;
    const still = motion.matches;
    if (!still) frame = requestAnimationFrame(draw);
    // Limit the cost on mobile and high refresh rate displays.
    const compact = height < 400;
    if (!still && time - last < (compact ? 31 : 15)) return;
    const dt = Math.min(0.05, (time - last) / 1000);
    last = time;
    clock = still ? 0 : clock + dt;
    sweep = still ? 1 : Math.min(1, sweep + dt / 1.45);
    const follow = still ? 1 : 1 - Math.exp(-5 * dt);
    cursor.x += (target.x - cursor.x) * follow;
    cursor.y += (target.y - cursor.y) * follow;
    cursor.strength = still ? 0 : cursor.strength + (target.strength - cursor.strength) * follow;
    hues.forEach((hue, i) => { hues[i] = hue + (palette[i] - hue) * follow; });

    const horizon = compact ? 0.67 : 0.64;
    const rise = compact ? 0.84 : 1;
    const pulse = 1.3 * sweep - 0.15;
    const px = (cursor.x - 0.5) * cursor.strength;
    const py = (cursor.y - 0.5) * cursor.strength;
    const light = (x: number, y: number, radius: number, hue: number, opacity: number) => {
      const glow = ctx.createRadialGradient(x * width, y * height, 0, x * width, y * height, radius);
      glow.addColorStop(0, `hsla(${hue}, 100%, 58%, ${opacity})`);
      glow.addColorStop(1, `hsla(${hue}, 100%, 50%, 0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(x * width - radius, y * height - radius, radius * 2, radius * 2);
    };

    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1;
    const radius = Math.min(width, height);
    light(0.08, 0.67, radius * 0.57, hues[0] + 14, 0.24);
    light(0.55, 0.68, radius * 0.62, hues[1], 0.21);
    light(0.86, 0.48, radius * 0.49, hues[2] - 9, 0.22);
    if (cursor.strength > 0.01) light(cursor.x, cursor.y, radius * 0.25, hues[1], 0.27 * cursor.strength);

    const ink = ctx.createLinearGradient(0, 0, width, 0);
    hues.forEach((hue, i) => ink.addColorStop(i / 2, `hsl(${hue},100%,${i === 1 ? 70 : 61}%)`));
    ctx.fillStyle = ink;
    const count = Math.min(stars.length, Math.floor(width * height / 340));
    for (let i = 0; i < count; i++) {
      const star = stars[i];
      const x = (star.x + clock * (0.003 + star.depth * 0.012)) % 1;
      const y = star.y + 0.018 * Math.sin(clock * 0.5 + i);
      ctx.globalAlpha = (0.35 + 0.3 * Math.sin(clock * 0.9 + i)) * bell((y - 0.6) / 0.29);
      ctx.fillRect((x - px * star.depth * 0.035) * width, (y - py * star.depth * 0.04) * height, star.size, star.size);
    }

    // Each row is further forward than the previous one. Lit crests are
    // formed by the rows converging as they tilt away from the camera.
    const rows = compact ? 64 : 112;
    const steps = Math.min(160, Math.ceil(width / 5));
    const t = clock * 0.46;
    ctx.strokeStyle = ink;
    ctx.lineCap = 'round';
    for (let row = 0; row < rows; row++) {
      const z = row / rows;
      const scale = 1 / (1.42 - 0.75 * z);
      const phase = t + 5 * z;
      const crestX = 0.78 + 0.074 * Math.sin(phase * 0.76) + (z - 0.45) * 0.18;
      const crestHeight = 0.32 + 0.075 * Math.cos(phase * 0.84);
      const lift = 0.33 * (z - 0.36);
      const crestScale = crestHeight * bell((z - 0.46) / 0.38);
      const swellX = 0.15 + 0.07 * Math.cos(phase);
      const swellScale = 0.16 * Math.sin(4.8 * z + 0.55 * Math.sin(t));
      const touchScale = cursor.strength * (0.075 - py * 0.11) * Math.sin(z * Math.PI);
      const intensity = 0.08 + 0.78 * Math.sin(Math.PI * z) ** 2;
      const thread = row % 4 === 0;
      ctx.globalAlpha = intensity * (thread ? 0.36 : 0.88);
      ctx.lineWidth = thread ? 0.75 : scale * (compact ? 1.15 : 1.55);
      ctx.setLineDash(thread ? [] : [0.05, (compact ? 4 : 5.4) * scale]);
      ctx.lineDashOffset = -clock * (8 + 7 * z);
      ctx.beginPath();
      for (let col = 0; col <= steps; col++) {
        const x = col / steps;
        const u = 0.5 + (x - 0.5) / scale + px * (z - 0.4) * 0.09;
        const crest = crestScale * bell((u - crestX) / 0.195);
        const swell = swellScale * bell((u - swellX) / 0.22);
        const ripple = 0.04 * Math.sin(u * 9 + 5 * z - t) + 0.018 * Math.sin(19 * u - 8 * z + t);
        const wave = sweep < 1 ? 0.082 * bell((x - pulse + (z - 0.5) * 0.18) / 0.105) : 0;
        const touch = touchScale * bell((x - cursor.x) / 0.15);
        const y = horizon + scale * rise * (lift - crest - swell + ripple - wave - touch + py * z * 0.06);
        ctx.lineTo(x * width, y * height);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (sweep < 1) light(pulse, horizon - 0.11, radius * 0.29, hues[1], 0.32 * Math.sin(Math.PI * sweep));
  }

  const schedule = () => {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden) frame = requestAnimationFrame(draw);
  };
  const size = new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(1800000 / (width * height || 1)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    schedule();
  });
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  const move = (event: PointerEvent) => {
    if (motion.matches || event.pointerType === 'touch') return;
    const box = canvas.getBoundingClientRect();
    target.x = clamp((event.clientX - box.left) / box.width);
    target.y = clamp((event.clientY - box.top) / box.height);
    target.strength = 1;
  };
  const leave = () => Object.assign(target, { x: 0.5, y: 0.5, strength: 0 });
  size.observe(canvas);
  visibility.observe(canvas);
  panel.addEventListener('pointermove', move);
  panel.addEventListener('pointerleave', leave);
  motion.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);

  return {
    select(symbol: string) {
      palette = scenes[symbol] ?? scenes.QQQ;
      sweep = 0;
      schedule();
    },
    stop() {
      cancelAnimationFrame(frame);
      size.disconnect();
      visibility.disconnect();
      panel.removeEventListener('pointermove', move);
      panel.removeEventListener('pointerleave', leave);
      motion.removeEventListener('change', schedule);
      document.removeEventListener('visibilitychange', schedule);
    },
  };
}
