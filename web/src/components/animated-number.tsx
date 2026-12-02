"use client";

import { useReducedMotion } from "motion/react";
import CountUp from "./reactbits/CountUp/CountUp";

/** React Bits CountUp, with the true value served to no-script readers and no count under reduced motion. */
export function AnimatedNumber({ value, prefix = "", suffix = "", className = "" }: { value: number; prefix?: string; suffix?: string; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <span className={className}>
      <span className="js-only">
        {reduce ? (
          `${prefix}${value}${suffix}`
        ) : (
          <CountUp to={value} duration={1.1} prefix={prefix} suffix={suffix} easing="expo" trigger="view" />
        )}
      </span>
      <noscript>{`${prefix}${value}${suffix}`}</noscript>
    </span>
  );
}
