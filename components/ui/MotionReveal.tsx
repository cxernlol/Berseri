"use client";

import type { ReactNode } from "react";
import { motion, MotionConfig } from "motion/react";

export function MotionReveal({ children, className }: { children: ReactNode; className?: string }) {
  return <MotionConfig reducedMotion="user">
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  </MotionConfig>;
}
