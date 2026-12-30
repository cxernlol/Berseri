"use client";

import type { ReactNode } from "react";
import { motion, MotionConfig, type HTMLMotionProps } from "motion/react";

export function MotionButton({ children, className, disabled, ...props }: HTMLMotionProps<"button"> & { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">
    <motion.button
      {...props}
      disabled={disabled}
      className={className}
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.14, ease: "easeOut" }}
    >
      {children}
    </motion.button>
  </MotionConfig>;
}
