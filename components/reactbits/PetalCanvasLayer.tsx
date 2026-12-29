"use client";

import React, { useEffect, useRef } from "react";

export function PetalCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    // Respect prefers-reduced-motion
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize, { passive: true });

    interface Petal {
      x: number;
      y: number;
      size: number;
      speedY: number;
      speedX: number;
      angle: number;
      angularSpeed: number;
      opacity: number;
      color: string;
    }

    const colors = [
      "rgba(252, 231, 243, ", // pink pastel
      "rgba(254, 205, 211, ", // soft rose
      "rgba(244, 214, 230, ", // plum pastel
      "rgba(255, 241, 242, ", // whisper pink
    ];

    const petals: Petal[] = Array.from({ length: 18 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 8 + 6,
      speedY: Math.random() * 0.8 + 0.4,
      speedX: (Math.random() - 0.5) * 0.6,
      angle: Math.random() * Math.PI * 2,
      angularSpeed: (Math.random() - 0.5) * 0.02,
      opacity: Math.random() * 0.5 + 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let lastFrame = 0;
    const render = (time: number) => {
      if (lastFrame && time - lastFrame < 32) {
        animId = requestAnimationFrame(render);
        return;
      }
      const step = lastFrame ? Math.min((time - lastFrame) / (1000 / 60), 3) : 1;
      lastFrame = time;
      ctx.clearRect(0, 0, width, height);

      petals.forEach((p) => {
        p.y += p.speedY * step;
        p.x += (p.speedX + Math.sin(p.y * 0.01) * 0.3) * step;
        p.angle += p.angularSpeed * step;

        if (p.y > height + 20) {
          p.y = -20;
          p.x = Math.random() * width;
        }
        if (p.x > width + 20) p.x = -20;
        if (p.x < -20) p.x = width + 20;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.beginPath();
        // Petal ellipse curve
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color}${p.opacity})`;
        ctx.fill();
        ctx.restore();
      });

      animId = requestAnimationFrame(render);
    };

    const updateVisibility = () => {
      cancelAnimationFrame(animId);
      lastFrame = 0;
      if (!document.hidden) animId = requestAnimationFrame(render);
    };
    document.addEventListener("visibilitychange", updateVisibility);
    updateVisibility();

    return () => {
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", updateVisibility);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
      aria-hidden="true"
    />
  );
}
