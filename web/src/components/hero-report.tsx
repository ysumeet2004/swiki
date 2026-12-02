"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { PauseIcon, PlayIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { scoreBand } from "@/lib/domain";
import { Icon } from "./icon";

/*
 * The landing page's example report, played as the product's real loop: a resume is scanned, scored, then
 * three fixes are made one by one. Every number follows the real formula (impact 40%, structure 35%,
 * keywords 25%), so 68 becomes 75, 82 and 85 exactly as the scorer would report it.
 * Server render, scripting off and reduced motion all show the still report at 68.
 */

type Sub = { impact: number; structure: number; keywords: number };
const BASE: Sub = { impact: 63, structure: 86, keywords: 50 };
const FIXES = [
  { title: "Add numbers to your results", priority: "high", line: 2, change: { impact: 81 } },
  { title: "Add SQL and Git, if you have used them", priority: "medium", line: 6, change: { keywords: 78 } },
  { title: "Link your GitHub profile", priority: "low", line: 0, change: { structure: 94 } },
] as const;
const PRIORITY = { high: ["badge-low", "High"], medium: ["badge-mid", "Medium"], low: ["badge-high", "Low"] } as const;
const LINES = [62, 88, 74, 92, 58, 80, 70, 86, 48];

/** Steps: 0 scanning, 1 scored, 2 to 4 that many fixes made minus one. */
const STEP_MS = [1900, 2100, 1500, 1500, 3200];
const SCORED = 1;

function subsAt(step: number): Sub {
  const s = { ...BASE };
  FIXES.slice(0, Math.max(0, step - 1)).forEach((f) => Object.assign(s, f.change));
  return s;
}
const total = (s: Sub) => Math.round(s.impact * 0.4 + s.structure * 0.35 + s.keywords * 0.25);

/** Eases a displayed number toward its target with requestAnimationFrame, so the ring and its figure move together. */
function useTween(target: number, ms = 900) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const origin = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - t, 4);
      const v = Math.round(origin + (target - origin) * eased);
      from.current = v;
      setValue(v);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}

export function HeroReport() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(SCORED);
  const [playing, setPlaying] = useState(false);
  const [inView, setInView] = useState(true);
  const root = useRef<HTMLDivElement>(null);

  // Start the loop once mounted, unless the visitor asked for less motion.
  useEffect(() => {
    if (reduce) return;
    const id = setTimeout(() => {
      setStep(0);
      setPlaying(true);
    }, 600);
    return () => clearTimeout(id);
  }, [reduce]);

  // Pause while scrolled out of view.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(!!entry?.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !inView || reduce) return;
    const id = setTimeout(() => setStep((s) => (s + 1) % STEP_MS.length), STEP_MS[step]);
    return () => clearTimeout(id);
  }, [step, playing, inView, reduce]);

  const scanning = step === 0;
  const subs = scanning ? { impact: 0, structure: 0, keywords: 0 } : subsAt(step);
  const score = useTween(scanning ? 0 : total(subs));
  const done = Math.max(0, step - 1);
  const band = scoreBand(score);
  const gain = step >= 2 ? total(subsAt(step)) - total(subsAt(step - 1)) : 0;
  const status = scanning
    ? "Reading the resume"
    : done === 0
      ? "3 fixes found, ranked by impact"
      : done < FIXES.length
        ? `Fixed: ${FIXES[done - 1]!.title}`
        : "All three fixed";

  return (
    <div ref={root} className="hero-stage" data-step={step}>
      <div className="hero-sheet" aria-hidden="true">
        <span className="hero-sheet-name" />
        {LINES.map((w, i) => {
          const fix = FIXES.findIndex((f) => f.line === i);
          const state = fix < 0 || scanning ? "" : fix < done ? "fixed" : "flag";
          return <span key={i} className="hero-sheet-line" data-state={state} style={{ "--w": `${w}%` } as React.CSSProperties} />;
        })}
        <span className="hero-sheet-beam" />
      </div>

      <div className="card hero-report">
        <div className="flex items-center justify-between gap-(--space-sm)">
          <p className="font-semibold">Example report</p>
          <div className="flex items-center gap-(--space-xs)">
            <span className="tag">Software engineering</span>
            {!reduce && (
              <button
                type="button"
                className="hero-pause"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? "Pause the example" : "Play the example"}
                aria-pressed={!playing}
              >
                <Icon icon={playing ? PauseIcon : PlayIcon} size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="hero-scores" aria-hidden="true">
          <div className={`score-ring band-${band.key}`} style={{ "--v": score, width: 136 } as React.CSSProperties}>
            <div>
              <span className="figure-num num">{score}</span>
              <span className="text-xs text-muted">of 100</span>
              <span className="text-sm font-semibold">{scanning ? "Reading" : band.label}</span>
            </div>
            {gain > 0 && <span key={step} className="hero-gain num">+{gain}</span>}
          </div>
          <div className="grid min-w-0 flex-1 gap-(--space-sm)">
            {(["impact", "structure", "keywords"] as const).map((k) => {
              const v = subs[k];
              return (
                <div key={k} className={`grid gap-(--space-2xs) band-${scoreBand(v).key}`}>
                  <div className="flex justify-between text-sm">
                    <span className="capitalize">{k}</span>
                    <span className="num font-semibold">{scanning ? "" : v}</span>
                  </div>
                  <div className="track">
                    <i className="hero-bar" style={{ "--p": v / 100 } as React.CSSProperties} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <ol className="hero-fixes" aria-hidden="true">
          {FIXES.map((f, i) => {
            const [cls, label] = PRIORITY[f.priority];
            const isDone = i < done;
            return (
              <li key={f.title} data-done={isDone} style={{ "--i": i } as React.CSSProperties}>
                <span className="hero-check">{isDone && <Icon icon={Tick02Icon} size={14} />}</span>
                <span className={`badge ${cls}`}>{label}</span>
                <span className="hero-fix-title">{f.title}</span>
              </li>
            );
          })}
        </ol>

        <p className="hero-status text-sm text-muted" aria-hidden="true">{status}</p>
      </div>
    </div>
  );
}
