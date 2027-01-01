// An illustration, not a chart. The fund's estimated one-year price curve
// shapes a moving relief. Depth, lighting and the scan are purely decorative.
const themes: Record<string, number[]> = {
  SPY: [168, 207, 247],
  QQQ: [192, 232, 279],
  DIA: [216, 262, 317],
};

const bell = (x: number) => Math.exp(-x * x);
const clamp = (n: number) => Math.max(0, Math.min(n, 1));
const flat = [0.5, 0.5];

export function createMarketSurface(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const panel = canvas.parentElement!;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0, height = 0, frame = 0, last = 0, clock = 0;
  let visible = false, paused = false;
  let palette = themes.QQQ;
  const hues = [...palette];
  let curve = flat;
  const ridge = new Float32Array(121).fill(0.5);
  const target = { x: 0, y: 0 };
  let tilt = 0, turn = 0;

  function draw(time: number) {
    frame = 0;
    if (!width || !height || !visible || document.hidden) return;
    const still = motion.matches || paused;
    if (!still) frame = requestAnimationFrame(draw);
    const compact = height < 400;
    if (!still && time - last < (compact ? 31 : 15)) return;
    const dt = Math.min(0.05, (time - last) / 1000);
    last = time;
    if (!still) clock += dt;
    const follow = still ? 1 : 1 - Math.exp(-4 * dt);
    if (!still) {
      tilt += (target.y - tilt) * follow;
      turn += (target.x - turn) * follow;
    }
    hues.forEach((hue, i) => { hues[i] += (palette[i] - hue) * follow; });
    for (let i = 0; i < ridge.length; i++) {
      const sample = curve[Math.round(i * (curve.length - 1) / (ridge.length - 1))];
      ridge[i] += (sample - ridge[i]) * follow;
    }

    // Orthographic camera. Keep the entire footprint clear of the fund switcher.
    const span = compact
      ? Math.min(width * 0.36, height - 120)
      : Math.min(width * 0.73, (height - 110) * 0.71);
    const cx = width * (compact ? 0.745 : 0.5);
    const cy = compact ? height * 0.565 : height * 0.56 + span * 0.16;
    const yaw = 0.54 + 0.18 * Math.sin(clock * 0.29) + turn * 0.32;
    const pitch = 0.43 + 0.032 * Math.sin(clock * 0.37) + tilt * 0.10;
    const dx = Math.cos(yaw) * span, dz = Math.sin(yaw) * span;
    const depth = Math.sin(pitch);
    const project = (x: number, z: number) => ({
      x: cx + dx * (x - 0.5) + dz * (z - 0.5) * 0.74,
      y: cy + depth * (dx * (z - 0.5) * 0.74 - dz * (x - 0.5)),
    });
    const glow = (x: number, y: number, size: number, hue: number, power: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, size);
      g.addColorStop(0, `hsla(${hue}, 100%, 60%, ${power})`);
      g.addColorStop(1, `hsla(${hue}, 100%, 55%, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - size, y - size, size * 2, size * 2);
    };

    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = 1;
    glow(cx - span * 0.27, cy - span * 0.08, span * 0.56, hues[0] + 23, 0.25);
    glow(cx + span * 0.24, cy - span * 0.23, span * 0.57, hues[2] - 12, 0.26);

    const ink = ctx.createLinearGradient(cx - span * 0.55, 0, cx + span * 0.55, 0);
    hues.forEach((hue, i) => ink.addColorStop(i / 2, `hsl(${hue}, 100%, 76%)`));
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const a = project(u, 0), b = project(u, 1), c = project(0, u), d = project(1, u);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
    }
    ctx.stroke();

    const rows = compact ? 20 : 36;
    const cols = compact ? 28 : 48;
    const amplitude = span * Math.cos(pitch);
    const scan = (clock * 0.105 + 0.3) % 1.32 - 0.16;
    const phase = clock * 0.68;

    // Paint translucent strips back to front. A shared row between adjacent
    // strips keeps the faces and grid intersections aligned as the mesh turns.
    const row = (z: number) => Array.from({ length: cols + 1 }, (_, i) => {
      const x = i / cols;
      const base = project(x, z);
      const u = clamp(x + 0.09 * Math.sin(z * 5 + phase) + 0.06 * (z - 0.5));
      const position = u * (ridge.length - 1);
      const k = Math.floor(position);
      const trend = ridge[k] + ((ridge[k + 1] ?? ridge[k]) - ridge[k]) * (position - k);
      const peak = bell((z - 0.44 + 0.13 * Math.sin(7 * x - phase)) / 0.28);
      const swell = bell((x - 0.21 - 0.1 * Math.cos(phase)) / 0.2) * bell((z - 0.62) / 0.34);
      const h = 0.075 + 0.105 * trend + (0.11 + 0.18 * trend) * peak + 0.13 * swell
        + 0.035 * Math.sin(10 * x + 7 * z - phase) + 0.018 * Math.cos(16 * z - 5 * x + phase);
      return { x: base.x, y: base.y - h * amplitude, floor: base.y, h };
    });
    let back = row(0);
    ctx.lineJoin = 'round';
    for (let j = 1; j <= rows; j++) {
      const z = j / rows;
      const front = row(z);
      const flash = bell((z - scan) / 0.045);
      const shade = ctx.createLinearGradient(front[0].x, 0, front[cols].x, 0);
      for (let i = 0; i <= cols; i += 2) {
        const u = i / cols;
        const hue = hues[0] + (hues[2] - hues[0]) * u + 16 * (z - 0.5);
        // Catch light on the crests where the mesh turns away from the viewer.
        const slope = (front[i].h - back[i].h) * rows;
        const sheen = bell((slope - 0.25) / 0.38) * front[i].h;
        const light = 6 + 93 * front[i].h + 60 * sheen + 21 * flash;
        shade.addColorStop(u, `hsl(${hue}, 87%, ${light}%)`);
      }
      ctx.globalAlpha = 0.86;
      ctx.fillStyle = shade;
      ctx.beginPath();
      for (const p of back) ctx.lineTo(p.x, p.y);
      for (let i = cols; i >= 0; i--) ctx.lineTo(front[i].x, front[i].y);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = 0.48 + 0.36 * flash;
      ctx.lineWidth = compact ? 0.55 : 0.85;
      ctx.strokeStyle = ink;
      ctx.beginPath();
      for (let i = 0; i <= cols; i++) {
        ctx.moveTo(back[i].x, back[i].y);
        ctx.lineTo(front[i].x, front[i].y);
      }
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = (compact ? 0.6 : 1) * (1 + 0.8 * flash);
      ctx.globalAlpha = Math.min(1, 0.62 + flash);
      ctx.beginPath();
      for (const p of front) ctx.lineTo(p.x, p.y);
      ctx.stroke();

      // Light travels continuously between rows without snapping to grid lines.
      ctx.globalAlpha = 1;
      if (z >= scan && z - scan < 1 / rows) {
        const f = (z - scan) * rows;
        const tracer = front.map((p, i) => ({
          x: p.x + f * (back[i].x - p.x),
          y: p.y + f * (back[i].y - p.y),
        }));
        ctx.globalAlpha = clamp(Math.min(scan, 1 - scan) * 10);
        ctx.strokeStyle = '#f1f8ff';
        ctx.lineWidth = compact ? 1 : 1.6;
        ctx.beginPath();
        for (const p of tracer) ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i <= cols; i += 4) {
          const p = tracer[i];
          glow(p.x, p.y, span * 0.055, hues[1], 0.48);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, compact ? 1 : 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
      }

      // Thin drop lines locate the two near edges on the base plane.
      back = front;
      if (j % 2) continue;
      const lastColumn = j === rows ? cols : 0;
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let i = 0; i <= lastColumn; i += 2) {
        const p = front[i];
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x, p.floor);
      }
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.9;
      for (let i = 0; i <= lastColumn; i += 4) {
        const p = front[i];
        ctx.fillRect(p.x - 1, p.floor - 1, 2, 2);
      }
    }
    ctx.globalAlpha = 1;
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
    target.x = (event.clientX - box.left) / box.width - 0.5;
    target.y = (event.clientY - box.top) / box.height - 0.5;
  };
  const leave = () => Object.assign(target, { x: 0, y: 0 });
  size.observe(canvas);
  visibility.observe(canvas);
  panel.addEventListener('pointermove', move);
  panel.addEventListener('pointerleave', leave);
  motion.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);

  return {
    select(fund?: MarketFund) {
      palette = themes[fund?.symbol ?? 'QQQ'] ?? themes.QQQ;
      curve = fund?.curve ?? flat;
      schedule();
    },
    pause(value: boolean) {
      paused = value;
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
