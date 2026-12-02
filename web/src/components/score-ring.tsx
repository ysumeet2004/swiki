import { scoreBand } from "@/lib/domain";
import { AnimatedNumber } from "./animated-number";

export function ScoreRing({ score, size = 168 }: { score: number; size?: number }) {
  const band = scoreBand(score);
  return (
    <div
      className={`score-ring band-${band.key}`}
      style={{ "--v": score, width: size } as React.CSSProperties}
      role="img"
      aria-label={`Resume score ${score} out of 100, ${band.label.toLowerCase()}`}
    >
      <div aria-hidden="true">
        <AnimatedNumber value={score} className="figure-num" />
        <span className="text-sm text-muted">of 100</span>
        <span className="text-sm font-semibold">{band.label}</span>
      </div>
    </div>
  );
}

export function SubScore({ label, value }: { label: string; value: number }) {
  const band = scoreBand(value);
  return (
    <div className={`grid gap-(--space-2xs) band-${band.key}`}>
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="num font-semibold">
          {value}
          <span className="visually-hidden"> out of 100, {band.label}</span>
          <span aria-hidden="true" className="ml-(--space-xs) font-normal text-muted">{band.label}</span>
        </span>
      </div>
      <div className="track" aria-hidden="true">
        <i style={{ width: `${Math.max(value, 2)}%` }} />
      </div>
    </div>
  );
}
