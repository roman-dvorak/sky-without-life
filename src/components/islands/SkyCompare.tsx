import { useEffect, useId, useRef, useState } from 'react';

/**
 * Interaktivní obloha na stránce s dopisem: návštěvník si vybere, kolik
 * satelitů obíhá Zemi, a přepíná mezi pohledem pouhým okem a snímkem
 * dalekohledu s dlouhou expozicí. Přepínač „slabší než 6 mag“ ukazuje, co by
 * změnil splněný první požadavek dopisu.
 *
 * Jde o ilustraci, ne o simulaci skutečných drah: počet stop je úměrný počtu
 * satelitů (jedna stopa = perTrack satelitů), dráhy jsou uspořádané do
 * rovnoběžných proudů jako u skutečných konstelací.
 */

export interface SkyCompareOption {
  key: string;
  label: string;
  caption: string;
  count: number;
}

export interface SkyCompareLabels {
  scenarios: string;
  view: string;
  eye: string;
  telescope: string;
  letter: string;
  unit: string;
  exposure: string;
  eyeCaption: string;
  eyeFaintCaption: string;
  telescopeCaption: string;
  telescopeFaintCaption: string;
}

interface Props {
  locale: string;
  options: SkyCompareOption[];
  initial: string;
  perTrack: number;
  labels: SkyCompareLabels;
}

type View = 'eye' | 'telescope';

interface Star {
  x: number;
  y: number;
  r: number;
  a: number;
  phase: number;
  /** Slabá hvězda, vidět jen na snímku dalekohledu. */
  deep: boolean;
}

interface Plane {
  cos: number;
  sin: number;
  offset: number;
  speed: number;
}

interface Sat {
  plane: Plane;
  s0: number;
  /** Malý příčný posun: satelity jedné roviny neletí po úplně stejné čáře. */
  off: number;
  cls: number;
}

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

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Dvě křížící se rodiny drah (vzestupná a sestupná část) a řidší polární dráhy. */
const FAMILIES = [
  { angle: -32, share: 0.42, speed: 0.022 },
  { angle: 212, share: 0.42, speed: 0.025 },
  { angle: 84, share: 0.16, speed: 0.017 },
];

/** Třídy jasnosti: většina satelitů je slabá, jasných je málo. */
const BRIGHTNESS = [
  { alpha: 0.32, width: 1, share: 0.44 },
  { alpha: 0.52, width: 1.15, share: 0.3 },
  { alpha: 0.78, width: 1.4, share: 0.18 },
  { alpha: 1, width: 1.8, share: 0.08 },
];

/** Délka expozice snímku dalekohledu v sekundách animace. */
const EXPOSURE = 9;
const EXPOSURE_HOLD = 1.6;

export default function SkyCompare({ locale, options, initial, perTrack, labels }: Props) {
  const [optionKey, setOptionKey] = useState(initial);
  const [view, setView] = useState<View>('eye');
  const [faint, setFaint] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const exposureRef = useRef<HTMLSpanElement>(null);
  const stateRef = useRef({ target: 0, view: 'eye' as View, faint: false });
  const redrawRef = useRef<() => void>(() => {});
  const id = useId();

  const option = options.find((o) => o.key === optionKey) ?? options[0];
  const format = (n: number) => new Intl.NumberFormat(locale).format(n);
  const maxTracks = Math.ceil(Math.max(...options.map((o) => o.count)) / perTrack);

  stateRef.current = { target: Math.max(1, Math.round(option.count / perTrack)), view, faint };

  useEffect(() => {
    redrawRef.current();
  }, [optionKey, view, faint]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let half = 0;
    let stars: Star[] = [];
    let sats: Sat[] = [];

    // Animované hodnoty, které plynule dojíždějí k cíli.
    let shown = stateRef.current.target;
    let fade = stateRef.current.faint ? 1 : 0;
    let lastView = stateRef.current.view;
    let exposureStart = 0;
    let lastTime = 0;
    let lastSecond = -1;

    let frame = 0;
    let running = false;
    let onScreen = true;

    const build = () => {
      const rand = mulberry32(20261208);
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const small = width < 640;
      const starCount = Math.min(2400, Math.round((width * height) / (small ? 380 : 480)));
      stars = Array.from({ length: starCount }, () => {
        const mag = rand();
        return {
          x: rand() * width,
          y: rand() * height,
          r: 0.45 + mag * mag * mag * 1.3,
          a: 0.3 + mag * 0.7,
          phase: rand() * Math.PI * 2,
          deep: rand() < 0.5,
        };
      });

      const diag = Math.hypot(width, height);
      half = diag / 2 + 40;
      const span = half * 2;
      const planeCount = small ? 26 : 44;
      const slots = Math.ceil(maxTracks / planeCount);

      const pickClass = () => {
        let roll = rand();
        for (let c = 0; c < BRIGHTNESS.length; c++) {
          roll -= BRIGHTNESS[c].share;
          if (roll <= 0) return c;
        }
        return 0;
      };

      const all: Sat[] = [];
      for (const family of FAMILIES) {
        const n = Math.max(2, Math.round(planeCount * family.share));
        for (let i = 0; i < n; i++) {
          const angle = rad(family.angle + (rand() - 0.5) * 3);
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          const extent = Math.abs(width * sin) + Math.abs(height * cos);
          const plane: Plane = {
            cos,
            sin,
            offset: ((i + 0.5 + (rand() - 0.5) * 0.5) / n - 0.5) * extent,
            speed: diag * family.speed * (0.92 + rand() * 0.16),
          };
          const phase = rand();
          const planeClass = pickClass();
          const spread = (extent / n) * 0.35;
          for (let k = 0; k < slots; k++) {
            all.push({
              plane,
              s0: ((k + phase + (rand() - 0.5) * 0.1) / slots) * span,
              off: (rand() - 0.5) * spread,
              cls: rand() < 0.65 ? planeClass : pickClass(),
            });
          }
        }
      }

      // Náhodné pořadí: při malém počtu jsou satelity roztroušené po celé
      // obloze, s přibývajícím počtem se dráhy zaplňují v souvislé proudy.
      for (let i = all.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [all[i], all[j]] = [all[j], all[i]];
      }
      sats = all;
    };

    const position = (s: Sat, t: number) => {
      const span = half * 2;
      return ((((s.s0 + s.plane.speed * t) % span) + span) % span) - half;
    };

    const point = (s: Sat, u: number): [number, number] => [
      width / 2 + u * s.plane.cos - (s.plane.offset + s.off) * s.plane.sin,
      height / 2 + u * s.plane.sin + (s.plane.offset + s.off) * s.plane.cos,
    ];

    const draw = (time: number) => {
      const { target, view: currentView, faint: wantFaint } = stateRef.current;
      const still = reducedMotion.matches || time === 0;
      const t = time / 1000;
      const dt = Math.min(0.1, Math.max(0, t - lastTime));
      lastTime = t;

      // Plynulý přechod mezi scénáři a zapnutím přepínače.
      if (still) {
        shown = target;
        fade = wantFaint ? 1 : 0;
      } else {
        shown += (target - shown) * Math.min(1, dt * 3.2);
        if (Math.abs(target - shown) < 0.5) shown = target;
        fade += ((wantFaint ? 1 : 0) - fade) * Math.min(1, dt * 4);
      }

      if (currentView !== lastView) {
        lastView = currentView;
        exposureStart = t;
      }

      const telescope = currentView === 'telescope';
      let exposure = EXPOSURE * 0.75;
      let exposureFade = 1;
      if (telescope && !still) {
        const elapsed = t - exposureStart;
        if (elapsed > EXPOSURE + EXPOSURE_HOLD) {
          exposureStart = t;
          exposure = 0;
        } else {
          exposure = Math.min(EXPOSURE, elapsed);
          if (elapsed > EXPOSURE) exposureFade = 1 - (elapsed - EXPOSURE) / EXPOSURE_HOLD;
        }
      }

      if (exposureRef.current) {
        const second = telescope ? Math.floor(exposure) : -1;
        if (second !== lastSecond) {
          lastSecond = second;
          exposureRef.current.textContent = telescope ? `${labels.exposure} 0:${String(second).padStart(2, '0')}` : '';
        }
      }

      // Pozadí: snímek dalekohledu je hlubší a ukáže i slabé hvězdy.
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      if (telescope) {
        sky.addColorStop(0, '#05070d');
        sky.addColorStop(1, '#0b1020');
      } else {
        sky.addColorStop(0, '#02040a');
        sky.addColorStop(0.7, '#060b18');
        sky.addColorStop(1, '#0e1a36');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#ffffff';
      for (const s of stars) {
        if (s.deep && !telescope) continue;
        const twinkle = telescope || still ? 1 : 0.82 + 0.18 * Math.sin(t * 1.3 + s.phase);
        ctx.globalAlpha = s.a * twinkle * (s.deep ? 0.55 : 1);
        if (s.r < 0.8) {
          ctx.fillRect(s.x, s.y, s.r * 1.5, s.r * 1.5);
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const count = Math.min(sats.length, Math.round(shown));
      // Pouhým okem satelity slabší než 6 mag zmizí; na snímku zůstanou, jen slabší.
      const satAlpha = telescope ? 1 - 0.6 * fade : 1 - fade;
      const scale = width < 640 ? 0.9 : 1;
      ctx.lineCap = 'round';
      ctx.strokeStyle = telescope ? '#dfe7ff' : '#ffffff';

      if (satAlpha > 0.01) {
        const start = t - exposure;
        for (let c = 0; c < BRIGHTNESS.length; c++) {
          ctx.globalAlpha = BRIGHTNESS[c].alpha * satAlpha * (telescope ? exposureFade * 0.85 : 1);
          ctx.lineWidth = BRIGHTNESS[c].width * scale * (telescope ? 0.85 : 1);
          ctx.beginPath();
          for (let i = 0; i < count; i++) {
            const s = sats[i];
            if (s.cls !== c) continue;
            const u = position(s, t);
            if (telescope) {
              // Čára od začátku expozice po současnou polohu.
              const u0 = position(s, start);
              const segments: [number, number][] = u >= u0 ? [[u0, u]] : [[u0, half], [-half, u]];
              for (const [a, b] of segments) {
                const [x0, y0] = point(s, a);
                const [x1, y1] = point(s, b);
                ctx.moveTo(x0, y0);
                ctx.lineTo(x1, y1);
              }
            } else {
              const [x, y] = point(s, u);
              if (x < -20 || x > width + 20 || y < -20 || y > height + 20) continue;
              const trail = Math.min(12, Math.max(5, s.plane.speed * 0.28));
              ctx.moveTo(x, y);
              ctx.lineTo(x - s.plane.cos * trail, y - s.plane.sin * trail);
            }
          }
          ctx.stroke();
        }
      }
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

    redrawRef.current = () => {
      if (!running) draw(0);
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
    visibility.observe(canvas);

    document.addEventListener('visibilitychange', sync);
    reducedMotion.addEventListener('change', sync);

    build();
    sync();

    return () => {
      stop();
      redrawRef.current = () => {};
      resize.disconnect();
      visibility.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reducedMotion.removeEventListener('change', sync);
    };
  }, [maxTracks, labels.exposure]);

  const caption =
    view === 'eye'
      ? faint
        ? labels.eyeFaintCaption
        : labels.eyeCaption
      : faint
        ? labels.telescopeFaintCaption
        : labels.telescopeCaption;

  return (
    <div className="sky-compare">
      <div className="sky-compare__stage">
        <canvas ref={canvasRef} className="sky-compare__canvas" aria-hidden="true" />
        <p className="sky-compare__count">
          <span className="big-number sky-compare__number">{format(option.count)}</span>
          <span className="sky-compare__unit">{labels.unit}</span>
        </p>
        <span ref={exposureRef} className="sky-compare__exposure" aria-hidden="true" />
      </div>

      <div className="sky-compare__controls">
        <fieldset className="sky-compare__group sky-compare__group--wide">
          <legend>{labels.scenarios}</legend>
          <div className="sky-compare__chips">
            {options.map((o) => (
              <label key={o.key} className="sky-compare__chip">
                <input
                  type="radio"
                  name={`${id}-count`}
                  value={o.key}
                  checked={o.key === optionKey}
                  onChange={() => setOptionKey(o.key)}
                />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="sky-compare__group">
          <legend>{labels.view}</legend>
          <div className="sky-compare__chips">
            {(['eye', 'telescope'] as const).map((v) => (
              <label key={v} className="sky-compare__chip">
                <input
                  type="radio"
                  name={`${id}-view`}
                  value={v}
                  checked={view === v}
                  onChange={() => setView(v)}
                />
                <span>{labels[v]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="sky-compare__switch">
          <input type="checkbox" role="switch" checked={faint} onChange={(e) => setFaint(e.target.checked)} />
          <span className="sky-compare__switch-track" aria-hidden="true" />
          <span>{labels.letter}</span>
        </label>
      </div>

      <p className="sky-compare__caption" aria-live="polite">
        <strong>
          {option.label}: {format(option.count)}.
        </strong>{' '}
        {option.caption} {caption}
      </p>
    </div>
  );
}
