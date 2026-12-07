import { useEffect, useRef } from 'react';

/**
 * Živá obloha v hero sekci.
 *
 * Při scrollu přibývají satelity a počítadlo běží od dnešního stavu k rozsahu
 * konstelace Starmind. Jde o ilustrační model, ne o simulaci skutečných drah.
 *
 * Bez JavaScriptu zůstane vidět počáteční číslo (vykreslené na serveru) a
 * statické pozadí z CSS. Při prefers-reduced-motion se vykreslí jeden
 * nehybný snímek s konečným stavem.
 */

export interface SkyHeroLabels {
  unit: string;
  today: string;
  growing: string;
  cap: string;
  beyond: string;
  starmind: string;
}

interface Props {
  locale: string;
  from: number;
  to: number;
  cap: number;
  labels: SkyHeroLabels;
}

interface Star {
  x: number;
  y: number;
  r: number;
  a: number;
  phase: number;
}

/** Jedna oběžná rovina: přímka přes oblohu, po které letí satelity za sebou. */
interface Plane {
  cos: number;
  sin: number;
  /** Kolmá vzdálenost dráhy od středu obrazu. */
  offset: number;
  speed: number;
  /** Délka motion-blur stopy v pixelech. */
  trail: number;
}

interface Sat {
  plane: Plane;
  /** Výchozí poloha podél dráhy. */
  s0: number;
  /** Práh 0–1: od jakého průběhu scrollu je satelit vidět. */
  reveal: number;
}

/** Vláček: skupina satelitů těsně za sebou na jedné dráze. */
interface Train {
  plane: Plane;
  s0: number;
  count: number;
  gap: number;
  reveal: number;
}

/** Deterministický generátor – obloha vypadá při každém načtení stejně. */
function mulberry32(seed: number) {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const rad = (deg: number) => (deg * Math.PI) / 180;

/**
 * Konstelace létají uspořádaně: satelity jedné slupky mají stejný sklon dráhy,
 * takže na obloze tvoří rovnoběžné proudy, které se kříží ve dvou hlavních
 * směrech (vzestupná a sestupná část dráhy). Třetí, řidší rodina jsou polární dráhy.
 * angle = směr letu na obrazovce, share = podíl rovin, speed = rychlost vůči úhlopříčce.
 */
const FAMILIES = [
  { angle: -32, share: 0.42, speed: 0.022 },
  { angle: 212, share: 0.42, speed: 0.025 },
  { angle: 84, share: 0.16, speed: 0.017 },
];

/** Třídy jasnosti: většina satelitů je slabá, jasných je málo. */
const BRIGHTNESS = [
  { alpha: 0.3, width: 1, share: 0.44 },
  { alpha: 0.5, width: 1.15, share: 0.3 },
  { alpha: 0.76, width: 1.4, share: 0.18 },
  { alpha: 1, width: 1.9, share: 0.08 },
];

export default function SkyHero({ locale, from, to, cap, labels }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const numberRef = useRef<HTMLSpanElement>(null);
  const stageRef = useRef<HTMLSpanElement>(null);

  const format = (n: number) => new Intl.NumberFormat(locale).format(n);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const track = root?.closest<HTMLElement>('[data-sky-track]');
    if (!root || !canvas || !ctx || !track) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const rand = mulberry32(20261207);

    let width = 0;
    let height = 0;
    let stars: Star[] = [];
    /** Satelity podle třídy jasnosti, v každé třídě seřazené podle prahu zobrazení. */
    let classes: Sat[][] = [];
    let trains: Train[] = [];
    /** Polovina délky dráhy přes obraz (s rezervou za okraji). */
    let half = 0;
    let frame = 0;
    let running = false;
    let onScreen = true;
    let lastCount = -1;
    let lastStage = '';

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const small = width < 768;
      const starCount = Math.min(1100, Math.round((width * height) / (small ? 1000 : 1300)));
      stars = Array.from({ length: starCount }, () => {
        const mag = rand();
        return {
          x: rand() * width,
          y: rand() * height,
          r: 0.5 + mag * mag * mag * 1.3,
          a: 0.35 + mag * 0.65,
          phase: rand() * Math.PI * 2,
        };
      });

      // Oběžné roviny: rovnoběžné proudy ve dvou křížících se směrech + polární dráhy.
      const diag = Math.hypot(width, height);
      half = diag / 2 + 40;
      const span = half * 2;
      const planeCount = small ? 18 : 30;
      const slots = small ? 30 : 56;

      const planes: { plane: Plane; order: number }[] = [];
      for (const family of FAMILIES) {
        const n = Math.max(2, Math.round(planeCount * family.share));
        for (let i = 0; i < n; i++) {
          // Roviny jedné slupky jsou téměř rovnoběžné a rozložené napříč oblohou.
          const angle = rad(family.angle + (rand() - 0.5) * 3);
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          const extent = Math.abs(width * sin) + Math.abs(height * cos);
          const speed = diag * family.speed * (0.92 + rand() * 0.16);
          planes.push({
            plane: {
              cos,
              sin,
              offset: ((i + 0.5 + (rand() - 0.5) * 0.5) / n - 0.5) * extent,
              speed,
              trail: Math.min(13, Math.max(6, speed * 0.28)),
            },
            // Pořadí, v jakém roviny přibývají: rodiny se prokládají.
            order: (i + rand() * 0.9) / n,
          });
        }
      }
      planes.sort((a, b) => a.order - b.order);

      const pickClass = () => {
        let roll = rand();
        for (let c = 0; c < BRIGHTNESS.length; c++) {
          roll -= BRIGHTNESS[c].share;
          if (roll <= 0) return c;
        }
        return 0;
      };

      classes = BRIGHTNESS.map(() => []);
      planes.forEach(({ plane }, rank) => {
        const activation = rank / (planes.length - 1);
        const phase = rand();
        // Satelity jedné roviny mají podobnou jasnost (stejná výška, stejné osvětlení).
        const planeClass = pickClass();
        for (let i = 0; i < slots; i++) {
          // Rovina se zaplňuje postupně: nejdřív každý čtvrtý satelit, pak každý druhý, pak všechny.
          const level = i % 4 === 0 ? 0 : i % 2 === 0 ? 1 : 2;
          classes[rand() < 0.65 ? planeClass : pickClass()].push({
            plane,
            s0: ((i + phase + (rand() - 0.5) * 0.08) / slots) * span,
            reveal: Math.min(1, activation * 0.7 + level * 0.15),
          });
        }
      });
      for (const list of classes) list.sort((a, b) => a.reveal - b.reveal);

      // Vláčky: čerstvě vypuštěné satelity letí těsně za sebou a jsou jasné.
      const trainSetup = [
        { angle: -18, across: -0.22, reveal: 0 },
        { angle: 200, across: 0.18, reveal: 0.3 },
        { angle: 38, across: 0.05, reveal: 0.62 },
      ].slice(0, small ? 2 : 3);
      trains = trainSetup.map((setup) => {
        const angle = rad(setup.angle);
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const extent = Math.abs(width * sin) + Math.abs(height * cos);
        return {
          plane: { cos, sin, offset: setup.across * extent, speed: diag * 0.03, trail: 3 },
          s0: rand() * span,
          count: Math.round((small ? 16 : 24) + rand() * 12),
          gap: small ? 8 : 10,
          reveal: setup.reveal,
        };
      });
    };

    const progress = () => {
      if (reducedMotion.matches) return 1;
      const rect = track.getBoundingClientRect();
      const distance = rect.height - window.innerHeight;
      if (distance <= 0) return 0;
      return clamp01(-rect.top / distance);
    };

    const updateCounter = (p: number) => {
      // Krátká prodleva na začátku a na konci, ať je vidět výchozí i konečné číslo.
      const q = clamp01((p - 0.04) / 0.88);
      const raw = from * Math.pow(to / from, q);
      const step = raw < 100_000 ? 100 : 1000;
      const count = q >= 1 ? to : q <= 0 ? from : Math.min(to, Math.round(raw / step) * step);

      if (count !== lastCount && numberRef.current) {
        numberRef.current.textContent = format(count);
        lastCount = count;
      }

      let stage = labels.beyond;
      if (count >= to) stage = labels.starmind;
      else if (count < from * 1.3) stage = labels.today;
      else if (count < cap * 0.9) stage = labels.growing;
      else if (count < cap * 1.4) stage = labels.cap;

      if (stage !== lastStage && stageRef.current) {
        stageRef.current.textContent = stage;
        lastStage = stage;
      }
      return q;
    };

    const draw = (time: number) => {
      const p = progress();
      const q = updateCounter(p);
      track.style.setProperty('--sky-progress', p.toFixed(3));
      const t = reducedMotion.matches ? 0 : time / 1000;

      // Obloha: s přibývajícími satelity lehce zesvětlá (rozptýlený jas).
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, '#02040a');
      sky.addColorStop(0.65, '#060b18');
      sky.addColorStop(1, '#0c1630');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);
      if (q > 0) {
        ctx.fillStyle = `rgba(122, 142, 190, ${(0.11 * q).toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
      }

      // Hvězdy: slabé mizí v jasu jako první.
      const dim = 1 - 0.55 * q;
      ctx.fillStyle = '#ffffff';
      for (const s of stars) {
        const twinkle = 0.82 + 0.18 * Math.sin(t * 1.3 + s.phase);
        const alpha = s.a * twinkle * (s.a < 0.5 ? dim * dim : dim);
        if (alpha < 0.03) continue;
        ctx.globalAlpha = alpha;
        if (s.r < 0.8) {
          ctx.fillRect(s.x, s.y, s.r * 1.6, s.r * 1.6);
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Satelity: krátké světlé stopy na uspořádaných drahách, přibývají se scrollem.
      const shown = 0.04 + 0.96 * Math.pow(q, 1.25);
      const span = half * 2;
      const cx = width / 2;
      const cy = height / 2;
      const scale = width < 768 ? 0.9 : 1;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#ffffff';
      for (let c = 0; c < classes.length; c++) {
        ctx.globalAlpha = BRIGHTNESS[c].alpha;
        ctx.lineWidth = BRIGHTNESS[c].width * scale;
        ctx.beginPath();
        for (const s of classes[c]) {
          if (s.reveal > shown) break;
          const pl = s.plane;
          const u = ((s.s0 + pl.speed * t) % span) - half;
          const x = cx + u * pl.cos - pl.offset * pl.sin;
          const y = cy + u * pl.sin + pl.offset * pl.cos;
          if (x < -30 || x > width + 30 || y < -30 || y > height + 30) continue;
          ctx.moveTo(x, y);
          ctx.lineTo(x - pl.cos * pl.trail, y - pl.sin * pl.trail);
        }
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      for (const train of trains) {
        if (train.reveal > shown) continue;
        const pl = train.plane;
        const head = train.s0 + pl.speed * t;
        for (let k = 0; k < train.count; k++) {
          const u = ((((head - k * train.gap) % span) + span) % span) - half;
          const x = cx + u * pl.cos - pl.offset * pl.sin;
          const y = cy + u * pl.sin + pl.offset * pl.cos;
          if (x < -30 || x > width + 30 || y < -30 || y > height + 30) continue;
          ctx.moveTo(x, y);
          ctx.lineTo(x - pl.cos * pl.trail, y - pl.sin * pl.trail);
        }
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    const loop = (time: number) => {
      draw(time);
      frame = requestAnimationFrame(loop);
    };

    const start = () => {
      if (running) return;
      if (reducedMotion.matches) {
        draw(0);
        return;
      }
      running = true;
      frame = requestAnimationFrame(loop);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    const sync = () => {
      stop();
      if (onScreen && !document.hidden) start();
    };

    const resize = new ResizeObserver(() => {
      build();
      if (!running) draw(0);
    });
    resize.observe(canvas);

    const visibility = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        sync();
      },
      { rootMargin: '100px' },
    );
    visibility.observe(track);

    document.addEventListener('visibilitychange', sync);
    reducedMotion.addEventListener('change', sync);

    build();
    root.dataset.ready = 'true';
    sync();

    return () => {
      stop();
      resize.disconnect();
      visibility.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reducedMotion.removeEventListener('change', sync);
    };
  }, [locale, from, to, cap, labels]);

  return (
    <div ref={rootRef} className="sky-hero">
      <canvas ref={canvasRef} className="sky-hero__canvas" aria-hidden="true" />
      <p className="sky-hero__counter">
        <span ref={numberRef} className="sky-hero__number big-number">
          {format(from)}
        </span>
        <span className="sky-hero__unit">{labels.unit}</span>
        <span ref={stageRef} className="sky-hero__stage">
          {labels.today}
        </span>
      </p>
    </div>
  );
}
