"use client";

import { memo, useId, useMemo } from "react";
import landDots from "@/data/land-dots.json";
import { chapters, jobPins, type LonLat } from "@/data/site";
import { storyLegs, worldTour, TOUR_FROM, TOUR_TO } from "@/data/story-routes";
import { palette, ink, paper, photoInk } from "@/lib/colors";
import { circlesPath, clamp01, easeInOutCubic, graticule, legLine, lerpView, makeView } from "@/lib/globe";
import s from "./Story.module.css";

type Props = {
  /** Raw scroll progress (linear), used to time the polaroids. */
  p: number;
  /** Visitor asked for less motion: polaroids only fade. */
  calm: boolean;
  /** Eased story progress, 0 (Boston) … 5 (Open to work). */
  q: number;
  /** Explore-mode amount, 0 … 1. */
  ex: number;
  /** Extra rotation from dragging, in degrees. */
  offset: LonLat;
  dragging: boolean;
  /** World-tour progress for chapter 4, 0 … 1. */
  tp: number;
  /** Pin the visitor clicked to open its polaroid: "ch:<index>" or "tour:<stop>" (or null). */
  picked: string | null;
  onPick: (key: string) => void;
};

const dots = landDots as unknown as LonLat[];

/** Where the world tour's photos sit (top-left corner, in globe units): lower left, clear of the turning globe's pins. */
const TOUR_PHOTO_AT = { x: 110, y: 560 };

function GlobeImpl({ p, calm, q, ex, offset, dragging, tp, picked, onPick }: Props) {
  const hatchId = useId().replace(/:/g, "");

  const g = useMemo(() => {
    // World tour (chapter 4): one smooth turn west, from Sydney across Asia and Europe to the Americas.
    const spin = 0.75 * tp + 0.25 * easeInOutCubic(tp); // close to steady speed, soft start and stop
    const tourCenter: LonLat = [TOUR_FROM[0] + (TOUR_TO[0] - TOUR_FROM[0]) * spin, TOUR_FROM[1] + (TOUR_TO[1] - TOUR_FROM[1]) * spin];
    // How far each stop has "arrived" (0 … 1): it pins in as the turn brings it to the front.
    const arrival = (lon: number) => (tp >= 1 ? 1 : clamp01((lon + 6 - tourCenter[0]) / 10));
    const viewOf = (i: number): LonLat => (i === 3 ? tourCenter : chapters[i].view);

    const qi = Math.min(chapters.length - 2, Math.floor(q));
    const base = lerpView(viewOf(qi), viewOf(qi + 1), q - qi);
    const center: LonLat = [base[0] + offset[0] * ex, Math.max(-80, Math.min(80, base[1] + offset[1] * ex))];
    const view = makeView(center);
    const near = (c: number) => clamp01(1 - Math.abs(q - c) * 1.6);
    const job = clamp01((q - 4.4) / 0.6);

    // Land: three depth buckets so the globe reads as round.
    const buckets: { x: number; y: number; r: number }[][] = [[], [], []];
    for (const d of dots) {
      const pt = view.project(d);
      if (pt.z <= 0.02) continue;
      const r = 0.9 + 1.3 * Math.sqrt(pt.z); // dot size: smaller at the edges for depth
      buckets[pt.z > 0.66 ? 2 : pt.z > 0.33 ? 1 : 0].push({ x: pt.x, y: pt.y, r });
    }

    const legs = storyLegs.flatMap((leg) => {
      const f = clamp01(q - leg.chapter);
      if (f <= 0) return [];
      const pts = legLine(leg.from, leg.to, f);
      const head = view.project(pts[pts.length - 1]);
      return [{ d: view.path({ type: "LineString", coordinates: pts }) ?? "", color: palette[leg.color].fill, head, showHead: f < 1 && head.z > 0 }];
    });

    // Travel stops: a small purple dot appears at each stop as the trip reaches it and stays afterwards.
    // Home places (Sydney, Nashville) already have their own pins, so they're skipped here.
    const homeNames = new Set(chapters.flatMap((ch) => (ch.place ? [ch.place.name] : [])));
    const tourStops: { name: string; x: number; y: number; a: number }[] = [];
    // Stops in the order the turn reaches them (east to west), each once.
    const stops = worldTour
      .filter((st, k, all) => !homeNames.has(st.name) && all.findIndex((o) => o.name === st.name) === k)
      .sort((a, b) => b.at[0] - a.at[0]);
    // Each stop with a photo gets an equal turn on screen, in the order the globe reaches them.
    const shown = stops.filter((st) => st.photo?.src);
    const slot = (name: string) => {
      const k = shown.findIndex((st) => st.name === name);
      return k < 0 ? null : { k, local: tp * shown.length - k };
    };
    if (tp > 0) {
      for (const st of stops) {
        const sl = slot(st.name);
        const a = Math.max(arrival(st.at[0]), sl ? clamp01(sl.local / 0.25) : 0);
        if (a <= 0) continue;
        const pt = view.project(st.at);
        if (pt.z > 0.05) tourStops.push({ name: st.name, x: pt.x, y: pt.y, a });
      }
    }

    type Pin = { key: string; x: number; y: number; r: number; color: string; ring: number; ringR: number; label: string; labelO: number; o: number; delay?: number; lx?: number; ly?: number; anchor?: "start" | "end" };
    const pins: Pin[] = [];
    // Job-search cities: no labels, they pop in one by one and twinkle at their own pace.
    if (job > 0) {
      jobPins.forEach((j, i) => {
        const p = view.project(j.at);
        if (p.z <= 0.05) return;
        pins.push({ key: j.name, x: p.x, y: p.y, r: 5, color: palette.open.fill, ring: 0.45, ringR: 12, label: "", labelO: 0, o: job, delay: i });
      });
    }
    const pinButtons: { key: string; name: string; x: number; y: number }[] = tourStops.filter((t) => t.a >= 1).map((t) => ({ key: `tour:${t.name}`, name: t.name, x: t.x, y: t.y }));
    chapters.forEach((ch, i) => {
      if (!ch.place) return;
      const p = view.project(ch.place.at);
      if (p.z <= 0.05) return;
      const reached = clamp01((q - i + 0.6) / 0.4);
      if (reached <= 0) return;
      if (ch.photo && reached > 0.5 && p.z > 0.25) pinButtons.push({ key: `ch:${i}`, name: ch.place.name, x: p.x, y: p.y });
      // Boston and New York are the top job targets: same size and color as the other home pins,
      // with a soft ring once "Open to work" starts.
      const big = ch.place.name === "Boston" || ch.place.name === "New York" ? job : 0;
      const act = near(i);
      pins.push({
        key: ch.place.name,
        x: p.x,
        y: p.y,
        r: 5 + 3 * act,
        color: palette[ch.color].fill,
        ring: Math.max(act, big * 0.7),
        ringR: 16,
        label: ch.place.name,
        labelO: Math.max(act, big, ex),
        o: reached,
      });
    });

    // Place labels so they never pile up: try right, below, left, then above each pin;
    // only hide a label if every spot is taken. The current chapter's place goes first.
    const kept: { x0: number; x1: number; y0: number; y1: number }[] = [];
    const order = [...pins].sort((a, b) => b.r - a.r);
    for (const p of order) {
      if (p.labelO <= 0.01) continue;
      const w = p.label.length * 10.4;
      const gap = p.r + 10;
      const spots: { lx: number; ly: number; anchor: "start" | "end"; x0: number }[] = [
        { lx: p.x + gap, ly: p.y + 6, anchor: "start", x0: p.x + gap }, // right
        { lx: p.x + gap - 4, ly: p.y + 26, anchor: "start", x0: p.x + gap - 4 }, // below-right
        { lx: p.x - gap, ly: p.y + 6, anchor: "end", x0: p.x - gap - w }, // left
        { lx: p.x + gap - 4, ly: p.y - 14, anchor: "start", x0: p.x + gap - 4 }, // above-right
      ];
      const fit = spots.find((sp) => {
        const box = { x0: sp.x0, x1: sp.x0 + w, y0: sp.ly - 18, y1: sp.ly + 4 };
        return !kept.some((k) => box.x0 < k.x1 && box.x1 > k.x0 && box.y0 < k.y1 && box.y1 > k.y0);
      });
      if (!fit) {
        p.labelO = 0;
        continue;
      }
      p.lx = fit.lx;
      p.ly = fit.ly;
      p.anchor = fit.anchor;
      kept.push({ x0: fit.x0, x1: fit.x0 + w, y0: fit.ly - 18, y1: fit.ly + 4 });
    }

    // Polaroids: one per chapter while you scroll through it. At "Open to work" they only appear when a pin is clicked.
    const photos: { key: string; x: number; y: number; rot: number; scale?: number; o: number; caption: string; sub: string; src?: string; tape: string; capInk: string }[] = [];
    const place = (at: LonLat | undefined) => {
      if (!at) return { x: 110, y: 560 }; // no pin (the world tour): lower left, out of the route's way
      const p = view.project(at);
      if (p.z <= 0) return null;
      return { x: Math.max(60, Math.min(560, p.x - 300)), y: Math.max(40, Math.min(560, p.y - 330)) };
    };
    // A pin was clicked: show that place's photo next to it.
    const pickedCh = picked?.startsWith("ch:") ? chapters[Number(picked.slice(3))] : null;
    const pickedStop = picked?.startsWith("tour:") ? worldTour.find((st) => st.name === picked.slice(5)) : null;
    if (pickedCh?.photo && pickedCh.place) {
      const pos = place(pickedCh.place.at);
      if (pos) photos.push({ key: `picked-${pickedCh.num}`, x: pos.x, y: pos.y, rot: pickedCh.photo.rotate, scale: 1, o: 1, caption: pickedCh.photo.caption, sub: pickedCh.photo.sub, src: pickedCh.photo.src, tape: palette[pickedCh.color].fill, capInk: palette[pickedCh.color].paperInk });
    }
    if (pickedStop) {
      const pos = place(pickedStop.at);
      if (pos) photos.push({ key: `picked-${pickedStop.name}`, x: pos.x, y: pos.y, rot: pickedStop.photo?.rotate ?? 3, scale: 1, o: 1, caption: pickedStop.photo?.caption ?? `[Photo · ${pickedStop.name}]`, sub: pickedStop.photo?.sub ?? "Travels", src: pickedStop.photo?.src, tape: palette.world.fill, capInk: palette.world.paperInk });
    }
    const anyPicked = Boolean(pickedCh || pickedStop);
    if (!anyPicked) chapters.forEach((ch, i) => {
      if (!ch.photo) return;
      // Timed on raw scroll: the old photo lifts away as the globe starts turning,
      // the new one is set down once the globe has nearly arrived.
      const t = p - i;
      const enter = clamp01((t + 0.4) / 0.3);
      const leave = clamp01((t - 0.3) / 0.2);
      const o = enter * (1 - leave);
      if (o <= 0.01) return;
      const pos = place(ch.photo.at ?? ch.place?.at);
      if (!pos) return;
      const e = 1 - Math.pow(1 - enter, 3); // ease-out: settles gently
      const dy = calm ? 0 : -36 * (1 - e) - 28 * leave;
      const tilt = calm ? 0 : 6 * (1 - e) - 3 * leave;
      const scale = calm ? 1 : 1.05 - 0.05 * e;
      photos.push({ key: ch.num, x: pos.x, y: pos.y + dy, rot: ch.photo.rotate + tilt, scale, o, caption: ch.photo.caption, sub: ch.photo.sub, src: ch.photo.src, tape: palette[ch.color].fill, capInk: palette[ch.color].paperInk });
    });
    // The world tour's photos, one at a time in the same spot: each settles in, then lifts away as the next one arrives.
    const tourT = p - 3;
    const tourO = clamp01((tourT + 0.4) / 0.3) * (1 - clamp01((tourT - 0.3) / 0.2));
    if (!anyPicked && tourO > 0.01 && tp > 0) {
      shown.forEach((st, k) => {
        const local = tp * shown.length - k;
        const enter = clamp01(local / 0.25);
        const leave = k === shown.length - 1 ? 0 : clamp01((local - 1) / 0.25);
        const o = tourO * enter * (1 - leave);
        if (o <= 0.01 || !st.photo?.src) return;
        const pos = TOUR_PHOTO_AT; // one fixed spot, so the photos swap in place instead of chasing their pins
        const e = 1 - Math.pow(1 - enter, 3);
        photos.push({
          key: `tour-${st.name}`,
          x: pos.x,
          y: pos.y + (calm ? 0 : -36 * (1 - e) - 28 * leave),
          rot: (k % 2 ? 3 : -3) + (calm ? 0 : 6 * (1 - e) - 3 * leave),
          scale: calm ? 1 : 1.05 - 0.05 * e,
          o,
          caption: st.photo.caption,
          sub: st.photo.sub,
          src: st.photo.src,
          tape: palette.world.fill,
          capInk: palette.world.paperInk,
        });
      });
    }
    return {
      graticule: view.path(graticule) ?? "",
      land: buckets.map((b) => circlesPath(b)),
      legs,
      tourStops,
      // The colored story routes stay visible all the way through "Open to work".
      legsO: 1,
      pins,
      pinButtons,
      photos,
    };
  }, [p, calm, q, ex, offset, dragging, tp, picked]);

  return (
    <>
    <svg viewBox="0 0 1000 1000" width="100%" height="100%" className={s.globeSvg} aria-hidden="true">
      <defs>
        <pattern id={hatchId} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="10" stroke={photoInk} strokeOpacity="0.12" strokeWidth="3" />
        </pattern>
      </defs>
      <circle cx="500" cy="500" r="470" strokeOpacity="0.3" strokeWidth="1.2" style={{ fill: "var(--globe-sea)", stroke: ink }} />
      <path d={g.graticule} fill="none" strokeOpacity="0.14" strokeWidth="1" style={{ stroke: ink }} />
      <path d={g.land[0]} fillOpacity="0.32" style={{ fill: ink }} />
      <path d={g.land[1]} fillOpacity="0.5" style={{ fill: ink }} />
      <path d={g.land[2]} fillOpacity="0.7" style={{ fill: ink }} />

      {g.legsO > 0.01 && (
        <g style={{ opacity: g.legsO }}>
          {g.legs.map((l, i) => (
            <g key={i}>
              <path d={l.d} fill="none" stroke={l.color} strokeWidth="3" strokeDasharray="8 7" strokeLinecap="round" />
              {l.showHead && <circle cx={l.head.x} cy={l.head.y} r="6" fill={l.color} />}
            </g>
          ))}
        </g>
      )}

      {g.tourStops.map((t) => (
        <circle key={t.name} cx={t.x} cy={t.y} r={5 * t.a} fill={palette.world.fill} strokeWidth="2" style={{ stroke: paper }} />
      ))}

      {g.pins.map((p) => (
        <g key={p.key} style={{ opacity: p.o }}>
          {p.delay !== undefined ? (
            // Job pin: pops in on its own beat, then twinkles at an uneven rhythm.
            <g className={s.pop} style={{ animationDelay: `${p.delay * 0.22}s` }}>
              <circle className={s.pulse} cx={p.x} cy={p.y} r={p.ringR} fill="none" stroke={p.color} strokeWidth="2" style={{ opacity: p.ring, animationDelay: `${(p.delay * 0.83) % 2.6}s`, animationDuration: `${2.6 + (p.delay % 3) * 0.9}s` }} />
              <circle className={s.twinkle} cx={p.x} cy={p.y} r={p.r} fill={p.color} strokeWidth="2" style={{ stroke: paper, animationDelay: `${(p.delay * 1.37) % 4}s`, animationDuration: `${3.4 + (p.delay % 4) * 0.8}s` }} />
            </g>
          ) : (
            <>
              {p.ring > 0.01 && <circle className={s.pulse} cx={p.x} cy={p.y} r={p.ringR} fill="none" stroke={p.color} strokeWidth="2" style={{ opacity: p.ring }} />}
              <circle cx={p.x} cy={p.y} r={p.r} fill={p.color} strokeWidth="2" style={{ stroke: paper }} />
            </>
          )}
          {p.labelO > 0.01 && (
            <text x={p.lx ?? p.x + p.r + 12} y={p.ly ?? p.y + 6} textAnchor={p.anchor ?? "start"} className={s.pinLabel} style={{ opacity: p.labelO }}>
              {p.label}
            </text>
          )}
        </g>
      ))}

      {g.photos.map((ph) => (
        <g key={ph.key} transform={`translate(${(ph.x + 115).toFixed(1)} ${(ph.y + 134).toFixed(1)}) rotate(${ph.rot.toFixed(2)}) scale(${(ph.scale ?? 1).toFixed(3)}) translate(-115 -134)`} style={{ opacity: ph.o }}>
          <rect x="6" y="8" width="230" height="268" fill="#000" fillOpacity="0.12" />
          <rect x="0" y="0" width="230" height="268" fill="#FFFDF8" stroke={photoInk} strokeOpacity="0.18" />
          {ph.src ? (
            <image href={ph.src} x="12" y="12" width="206" height="196" preserveAspectRatio="xMidYMid slice" />
          ) : (
            <>
              <rect x="12" y="12" width="206" height="196" fill="#E8E1D2" />
              <rect x="12" y="12" width="206" height="196" fill={`url(#${hatchId})`} />
            </>
          )}
          <rect x="80" y="-12" width="70" height="24" fill={ph.tape} fillOpacity="0.85" transform="rotate(-3 115 0)" />
          <text x="115" y="236" textAnchor="middle" className={s.photoCap} fill={ph.capInk}>
            {ph.caption}
          </text>
          <text x="115" y="255" textAnchor="middle" className={s.photoSub}>
            {ph.sub}
          </text>
        </g>
      ))}
    </svg>
      {/* Real buttons over the home pins: click (or tap, or Enter) to open that place's photo. */}
      {g.pinButtons.map((b) => (
        <button
          key={b.key}
          type="button"
          className={s.pinBtn}
          style={{ left: `${b.x / 10}%`, top: `${b.y / 10}%` }}
          aria-label={`Show my ${b.name} photo`}
          aria-pressed={picked === b.key}
          onClick={() => onPick(b.key)}
        />
      ))}
    </>
  );
}

export const Globe = memo(GlobeImpl);
