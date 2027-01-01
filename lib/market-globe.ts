import bands from './land-bands.json';

const rad = Math.PI / 180;
const circle = 2 * Math.PI;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const themes: Record<string, number[]> = {
  SPY: [166, 203, 239],
  QQQ: [187, 229, 275],
  DIA: [215, 259, 311],
};

function point(lat: number, lon: number) {
  const ring = Math.cos(lat * rad);
  return { x: ring * Math.sin(lon * rad), y: Math.sin(lat * rad), z: ring * Math.cos(lon * rad) };
}
type Point = ReturnType<typeof point>;

const grid = [
  ...Array.from({ length: 11 }, (_, i) => Array.from({ length: 121 }, (_, j) => point(i * 15 - 75, j * 3))),
  ...Array.from({ length: 24 }, (_, i) => Array.from({ length: 61 }, (_, j) => point(j * 3 - 90, i * 15))),
];

// Natural Earth 1:110m land (public domain), sampled at one-degree latitude
// intervals, south to north. Each pair is a west/east longitude span on land.
function continents(step: number) {
  const dots: Point[] = [];
  for (let row = 0; row < bands.length; row += step) {
    const lat = row - 89.5;
    const spacing = step / Math.cos(lat * rad);
    const edges = bands[row];
    for (let i = 0; i < edges.length; i += 2) {
      for (let lon = Math.ceil(edges[i] / spacing) * spacing; lon < edges[i + 1]; lon += spacing) {
        dots.push(point(lat, lon));
      }
    }
  }
  return dots;
}

const markets = {
  'New York': point(40.71, -74.01),
  Chicago: point(41.88, -87.63),
  'San Francisco': point(37.77, -122.42),
  'Mexico City': point(19.43, -99.13),
  'São Paulo': point(-23.55, -46.63),
  London: point(51.51, -0.12),
  Frankfurt: point(50.11, 8.68),
  Johannesburg: point(-26.2, 28.04),
  Dubai: point(25.2, 55.27),
  Mumbai: point(18.93, 72.83),
  Singapore: point(1.28, 103.85),
  'Hong Kong': point(22.3, 114.17),
  Tokyo: point(35.68, 139.69),
  Sydney: point(-33.87, 151.21),
};
type City = keyof typeof markets;
const cities = Object.keys(markets) as City[];
const labels = new Set<City>([
  'New York', 'San Francisco', 'São Paulo', 'London', 'Johannesburg', 'Mumbai', 'Singapore', 'Tokyo', 'Sydney',
]);

// Lift the route above the sphere along the great circle between two markets.
function route(from: City, to: City) {
  const a = markets[from], b = markets[to];
  const height = 0.24 * Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const angle = Math.acos(a.x * b.x + a.y * b.y + a.z * b.z);
  const at = (t: number) => {
    const scale = (1 + height * Math.sin(Math.PI * t)) / Math.sin(angle);
    const u = Math.sin((1 - t) * angle) * scale, v = Math.sin(t * angle) * scale;
    return { x: a.x * u + b.x * v, y: a.y * u + b.y * v, z: a.z * u + b.z * v };
  };
  const path = Array.from({ length: 65 }, (_, i) => at(i / 64));
  return { from, to, path, at };
}

const routes = [
  route('New York', 'London'), route('São Paulo', 'New York'), route('London', 'Johannesburg'),
  route('Chicago', 'Frankfurt'), route('Mexico City', 'São Paulo'), route('São Paulo', 'Johannesburg'),
  route('London', 'Dubai'), route('Frankfurt', 'Mumbai'), route('Johannesburg', 'Dubai'),
  route('Mumbai', 'Singapore'), route('Dubai', 'Hong Kong'), route('Singapore', 'Sydney'),
  route('Hong Kong', 'Tokyo'), route('Tokyo', 'Sydney'), route('Tokyo', 'San Francisco'),
  route('Sydney', 'San Francisco'), route('San Francisco', 'New York'), route('Chicago', 'Mexico City'),
];

export function createMarketGlobe(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const panel = canvas.parentElement!;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0, height = 0, frame = 0, last = 0, clock = 0;
  let visible = false, paused = false;
  let palette = themes.QQQ;
  const hues = [...palette];
  let dots: Point[] = [];
  let step = 0;
  let turn = 0, tilt = 0;
  const target = { x: 0, y: 0 };

  function draw(time: number) {
    if (!width || !height || !visible || document.hidden) return;
    const compact = height < 400;
    const still = motion.matches || paused;
    if (!still) frame = requestAnimationFrame(draw);
    if (!still && time - last < (compact ? 31 : 15)) return;
    const dt = Math.min(0.05, (time - last) / 1000);
    last = time;
    const follow = 1 - Math.exp(-4 * dt);
    if (!still) {
      clock += dt;
      turn += (target.x - turn) * follow;
      tilt += (target.y - tilt) * follow;
    }
    hues.forEach((hue, i) => { hues[i] = still ? palette[i] : hue + (palette[i] - hue) * follow; });

    // Leave room for the arcs around the rim and for the quote and fund controls.
    const cx = width * (compact ? 0.72 : 0.5);
    const cy = compact ? height * 0.5 - 9 : height * 0.58;
    const r = compact ? Math.min(width * 0.19, height * 0.5 - 57) : Math.min(width * 0.37, height * 0.345 - 65);
    const yaw = -43 * rad + clock * 0.103 + turn * 0.44;
    const pitch = 0.32 - tilt * 0.24;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const up = Math.sin(pitch), front = Math.cos(pitch);

    // Orthographic camera. Positive depth faces the viewer.
    function project(p: Point) {
      const depth = p.x * sin + p.z * cos;
      return {
        x: cx + r * (p.x * cos - p.z * sin),
        y: cy + r * (depth * up - p.y * front),
        z: depth * front + p.y * up,
      };
    }

    const disc = (x: number, y: number, radius: number) => {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, circle);
      ctx.fill();
    };
    const glow = (x: number, y: number, size: number, hue: number, power: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, size);
      g.addColorStop(0, `hsla(${hue}, 100%, 60%, ${power})`);
      g.addColorStop(1, `hsla(${hue}, 100%, 55%, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - size, y - size, 2 * size, 2 * size);
    };

    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = 1;
    glow(cx - r * 0.57, cy - r * 0.2, r * 1.23, hues[0] + 18, 0.43);
    glow(cx + r * 0.56, cy, r * 1.24, hues[2] - 8, 0.50);

    const ink = ctx.createLinearGradient(cx - r, cy - r * 0.3, cx + r, cy + r * 0.3);
    hues.forEach((hue, i) => ink.addColorStop(i / 2, `hsl(${hue}, 100%, ${i ? 73 : 64}%)`));
    const ocean = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    ocean.addColorStop(0, '#0b1129');
    ocean.addColorStop(0.72, `hsl(${hues[1]}, 68%, 15%)`);
    ocean.addColorStop(0.94, `hsl(${hues[1]}, 82%, 28%)`);
    ocean.addColorStop(1, `hsl(${hues[1]}, 95%, 56%)`);
    ctx.fillStyle = ocean;
    disc(cx, cy, r);
    ctx.strokeStyle = ink;
    ctx.lineWidth = compact ? 0.8 : 1.4;
    ctx.stroke();

    ctx.beginPath();
    for (const line of grid) {
      let pen = false;
      for (const pt of line) {
        const p = project(pt);
        if (p.z > 0) {
          if (pen) ctx.lineTo(p.x, p.y);
          else ctx.moveTo(p.x, p.y);
        }
        pen = p.z > 0;
      }
    }
    ctx.lineWidth = 0.65;
    ctx.globalAlpha = 0.24;
    ctx.stroke();

    ctx.globalAlpha = 0.94;
    ctx.fillStyle = ink;
    ctx.beginPath();
    const size = Math.max(0.72, r * step * 0.0059);
    for (const dot of dots) {
      const { x, y, z } = project(dot);
      if (z <= 0) continue;
      const radius = size * (0.42 + 0.58 * z);
      ctx.moveTo(x + radius, y);
      ctx.arc(x, y, radius, 0, circle);
    }
    ctx.fill();

    // The lights illustrate connections, independent of trading hours or prices.
    const pins = new Map(cities.map(city => [city, { ...project(markets[city]), pulse: 0 }]));
    routes.forEach(({ from, to, path, at }, i) => {
      const start = pins.get(from)!, end = pins.get(to)!;
      const fade = clamp(Math.min(start.z, end.z) * 5);
      if (!fade) return;
      const travel = ((clock * 0.245 + i * 0.381 + 0.33) % 1) * 1.45;
      end.pulse = Math.max(end.pulse, fade * clamp(1 - Math.abs(1 - travel) * 3.2));
      ctx.beginPath();
      for (const point of path) {
        const p = project(point);
        ctx.lineTo(p.x, p.y);
      }
      ctx.lineWidth = compact ? 0.75 : 1.15;
      ctx.globalAlpha = fade * 0.68;
      ctx.strokeStyle = ink;
      ctx.stroke();

      const head = clamp(travel), tail = clamp(travel - 0.31);
      if (tail >= head) return;
      // Evaluate both ends continuously so the light never steps between samples.
      const a = project(at(tail)), b = project(at(head));
      const streak = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      streak.addColorStop(0, '#ffffff00');
      streak.addColorStop(1, '#fff');
      ctx.globalAlpha = fade * clamp((1.31 - travel) * 4);
      ctx.strokeStyle = streak;
      ctx.lineWidth = compact ? 1 : 1.8;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      for (let j = Math.ceil(tail * 64); j < head * 64; j++) {
        const p = project(path[j]);
        ctx.lineTo(p.x, p.y);
      }
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      glow(b.x, b.y, compact ? 5 : 12, hues[0], 0.85);
      ctx.fillStyle = '#fff';
      disc(b.x, b.y, compact ? 1 : 2);
    });

    const unit = compact ? 0.55 : Math.min(1.25, r / 200);
    for (const [name, { x, y, z, pulse }] of pins) {
      if (z <= 0) continue;
      const fade = clamp(z * 6);
      const hue = hues[0] + (hues[2] - hues[0]) * clamp(0.5 + (x - cx) / r);
      ctx.globalAlpha = fade;
      glow(x, y, unit * (17 + pulse * 22), hue, 0.85);
      ctx.fillStyle = '#fff';
      disc(x, y, unit * (3 + pulse * 1.7));
      ctx.strokeStyle = '#fff';
      ctx.globalAlpha = fade * (0.55 + pulse * 0.45);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, (6 + pulse * 7) * unit, 0, circle);
      ctx.stroke();

      if (compact || !labels.has(name) || z < 0.43) continue;
      ctx.globalAlpha = clamp((z - 0.43) * 5);
      ctx.font = `500 ${Math.max(11, Math.min(15, r * 0.058))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#080e29bb';
      // Keep the longest US label clear of Mexico City as the coast turns away.
      const labelX = name === 'San Francisco' ? x - 25 : x;
      const labelY = y + Math.max(23, 25 * unit);
      ctx.strokeText(name, labelX, labelY);
      ctx.fillText(name, labelX, labelY);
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
    const spacing = height < 400 ? 2 : 1;
    if (step !== spacing) {
      step = spacing;
      dots = continents(step);
    }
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
    select(symbol: string) {
      palette = themes[symbol] ?? themes.QQQ;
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
