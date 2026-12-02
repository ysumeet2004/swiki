"use client";

import BlurText from "./reactbits/BlurText/BlurText";

/** React Bits BlurText as the page's h1. BlurText renders a <p>, so the heading role sits on the wrapper. */
export function HeroTitle({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div role="heading" aria-level={1} className={className}>
      <BlurText text={text} trigger="load" animateBy="words" direction="bottom" delay={60} stepDuration={0.32} blur={6} distance={14} />
    </div>
  );
}
