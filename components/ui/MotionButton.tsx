"use client";

import type { ReactNode } from "react";
import { motion, MotionConfig, type HTMLMotionProps } from "motion/react";

export function MotionButton({ children, className, disabled, ...props }: HTMLMotionProps<"button"> & { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.button
        {...props}
        disabled={disabled}
        className={className}
        whileHover={disabled ? undefined : { y: -1 }}
        whileTap={disabled ? undefined : { scale: 0.97 }}
        transition={{ type: "spring", stiffness: 520, damping: 30, mass: 0.6 }}
      >
        {children}
      </motion.button>
    </MotionConfig>
  );
}
