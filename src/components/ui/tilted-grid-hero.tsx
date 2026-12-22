import * as React from 'react';
import {cn} from '../../lib/utils';

/* ── the curved row ──────────────────────────────────────────────
 * Scroll Tilted Grid turned on its side, with the tilt drawn as a curve.
 * One row of images streams from right to left around the inside of a
 * cylinder. The centre faces you flat, the ends bend toward you so each
 * end image curves along its length, and the ends fade into the page.
 *
 * A CSS box can't bend, so every tile is cut into SLICES vertical strips,
 * each a flat facet of the cylinder showing its share of the image. The
 * strips sit still inside their tile, each turned its own few degrees
 * round the cylinder's axis, and the tile (preserve-3d) is what moves: one
 * rotateY about that same axis carries the whole tile along the arc. A
 * tile is one animation, so its strips can never drift apart or show
 * different images. Only a tile's delay differs, and that sets where on
 * the arc it sits. The band is transform-only on the compositor; the fade
 * is a static mask over it.
 *
 * The only JS is a ResizeObserver that sizes the loop, and a handler that
 * hands a tile its next image each time it wraps, out of sight.
 * ─────────────────────────────────────────────────────────────── */

const SLICES = 16;
const CAMERA = 1.68;
const MAX_WIDTH = 55;

function arc(bend: number) {
  return (CAMERA - 1 + Math.cos(bend)) / (2 * CAMERA * Math.sin(bend));
}

function measure(
  width: number,
  height: number,
  tile: number,
  aspect: number,
  gap: number,
  bend: number,
) {
  const h = Math.min(
    (tile / 100) * height,
    ((MAX_WIDTH / 100) * width) / aspect,
  );
  const radius = width * arc(bend);
  if (!(h > 0) || !(radius > 0)) {
    return {columns: 4, sweep: 0, unit: 0, limit: 0};
  }
  const deg = (rad: number) => (rad * 180) / Math.PI;
  const unit = deg(h / radius);
  const pitch = (aspect + gap / 100) * unit;
  const limit = deg(bend) + (aspect * unit) / 2;
  // Add +2 offscreen columns so tile wrap-around always happens well behind the static edge fades
  const columns = Math.min(60, Math.max(4, Math.ceil((2 * limit) / pitch) + 2));
  const round = (n: number) => +n.toFixed(4);
  const sweep = round((columns * pitch) / 2);
  return {
    columns,
    sweep,
    unit: round(unit),
    limit: round(Math.min(sweep - 0.5, limit)),
  };
}

export type TiltedGridImage = {
  src: string;
  alt?: string;
};

export type TiltedGridHeroProps = {
  images: TiltedGridImage[];
  speed?: number;
  tileHeight?: number;
  aspectRatio?: number;
  gap?: number;
  axis?: number;
  curve?: number;
  fade?: number;
  fadeColor?: string;
  children?: React.ReactNode;
  className?: string;
};

export function TiltedGridHero({
  images,
  speed = 4,
  tileHeight = 26,
  aspectRatio = 16 / 9,
  gap = 6,
  axis = 56,
  curve = 80,
  fade = 12,
  fadeColor = '#050507',
  children,
  className,
  ...props
}: React.ComponentProps<'div'> & TiltedGridHeroProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const orbit = `tgh-o-${id}`;
  const tile = `tgh-t-${id}`;
  // Clamp max bend to avoid near-90deg grazing-plane flicker on the right/left cylinder edges
  const bend = (Math.min(72, Math.max(5, curve)) * Math.PI) / 180;

  const [layout, setLayout] = React.useState<ReturnType<typeof measure> | null>(
    null,
  );
  const [shown, setShown] = React.useState<Record<number, number>>({});

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const {width, height} = entry.contentRect;
      const next = measure(width, height, tileHeight, aspectRatio, gap, bend);
      setLayout((prev) =>
        prev?.columns === next.columns &&
        prev.sweep === next.sweep &&
        prev.unit === next.unit
          ? prev
          : next,
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [tileHeight, aspectRatio, gap, bend]);

  React.useEffect(() => {
    for (const {src} of images) {
      const img = new Image();
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.src = src;
      img.decode?.().catch(() => {});
    }
  }, [images]);

  const {columns, sweep, unit} =
    layout ?? measure(1200, 560, tileHeight, aspectRatio, gap, bend);

  const u = (n: number) =>
    `calc(${+n.toFixed(4)} * min(${tileHeight}cqh, ${+(
      MAX_WIDTH / aspectRatio
    ).toFixed(4)}cqw))`;

  const r = 100 * arc(bend);
  const radius = `${+r.toFixed(3)}cqw`;
  const turn = (deg: number) =>
    `translateZ(${radius}) rotateY(${+deg.toFixed(4)}deg) translateZ(-${radius})`;

  // Pure transform-only animation so Chromium never flattens preserve-3d (which occurs whenever opacity < 1)
  const css =
    `@keyframes ${orbit}{` +
    `from{transform:${turn(-sweep)}}` +
    `to{transform:${turn(sweep)}}}` +
    `@media(prefers-reduced-motion:reduce){.${tile}{animation-play-state:paused}}`;

  const share = aspectRatio / SLICES;
  const duration = columns * speed;
  const clampedFade = Math.min(35, Math.max(8, fade));

  return (
    <div
      ref={ref}
      className={cn('relative overflow-hidden isolate', className)}
      {...props}
      style={{containerType: 'size', ...props.style}}
    >
      <style>{css}</style>

      {/* Isolated z-0 compositor layer keeps positive-Z cylinder tiles from interpenetrating overlays */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden transition-opacity duration-500"
        style={{
          opacity: layout ? 1 : 0,
          contain: 'layout paint style',
          transform: 'translate3d(0, 0, 0)',
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            perspective: `${+(r * CAMERA).toFixed(3)}cqw`,
            perspectiveOrigin: `50% ${axis}%`,
          }}
        >
          {Array.from({length: columns}, (_, t) => {
            const first = columns - 1 - t;
            const img = images[(shown[t] ?? first) % Math.max(images.length, 1)];
            return (
              <div
                key={t}
                className={cn(tile, 'absolute')}
                style={{
                  left: `calc(50% - ${u(aspectRatio / 2)})`,
                  top: `calc(${axis}% - ${u(0.5)})`,
                  width: u(aspectRatio),
                  height: u(1),
                  transformStyle: 'preserve-3d',
                  willChange: 'transform',
                  animation: `${orbit} ${duration}s linear ${-t * speed}s infinite`,
                }}
                onAnimationIteration={(e) => {
                  const lap = Math.round(e.elapsedTime / duration);
                  setShown((prev) => {
                    const next = lap * columns + first;
                    return prev[t] === next ? prev : {...prev, [t]: next};
                  });
                }}
              >
                {Array.from({length: SLICES}, (_, k) => (
                  <div
                    key={k}
                    className={cn(
                      'absolute top-0 overflow-hidden bg-transparent',
                      k === 0 && 'rounded-l-xl',
                      k === SLICES - 1 && 'rounded-r-xl',
                    )}
                    style={{
                      left: u((aspectRatio - share) / 2),
                      width:
                        k === SLICES - 1 ? u(share) : `calc(${u(share)} + 2px)`,
                      height: u(1),
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: turn(
                        (aspectRatio / 2 - (k + 0.5) * share) * unit,
                      ),
                    }}
                  >
                    {img ? (
                      <img
                        src={img.src}
                        alt={k === 0 ? (img.alt ?? '') : ''}
                        draggable={false}
                        loading="eager"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="absolute top-0 max-w-none object-cover"
                        style={{
                          left: u(-k * share),
                          width: u(aspectRatio),
                          height: u(1),
                        }}
                      />
                    ) : null}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Static GPU-promoted edge fade overlays safely hide the offscreen wrap on both edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-[3]"
        style={{
          width: `${clampedFade}%`,
          transform: 'translate3d(0, 0, 0)',
          background: `linear-gradient(90deg, ${fadeColor} 0%, ${fadeColor}f0 18%, ${fadeColor}a6 48%, ${fadeColor}38 78%, transparent 100%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-[3]"
        style={{
          width: `${clampedFade}%`,
          transform: 'translate3d(0, 0, 0)',
          background: `linear-gradient(270deg, ${fadeColor} 0%, ${fadeColor}f0 18%, ${fadeColor}a6 48%, ${fadeColor}38 78%, transparent 100%)`,
        }}
      />

      {children}
    </div>
  );
}

export default TiltedGridHero;
