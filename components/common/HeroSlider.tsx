"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";
import { defaultSiteContent, type HeroSlide } from "@/lib/site-content";

export type SlideData = HeroSlide;

interface HeroSliderProps {
  slides?: SlideData[];
  autoSlideInterval?: number; // milidetik
}

export function HeroSlider({
  slides = defaultSiteContent.heroSlides,
  autoSlideInterval = 5000,
}: HeroSliderProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loadedSlides, setLoadedSlides] = useState<Set<number>>(() => new Set());
  const activeIndex = slides.length ? Math.min(currentIndex, slides.length - 1) : 0;

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => {
      const safe = slides.length ? Math.min(prev, slides.length - 1) : 0;
      return safe === 0 ? slides.length - 1 : safe - 1;
    });
  }, [slides.length]);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => {
      const safe = slides.length ? Math.min(prev, slides.length - 1) : 0;
      return safe === slides.length - 1 ? 0 : safe + 1;
    });
  }, [slides.length]);

  // Auto-slide setiap 5 detik
  useEffect(() => {
    if (slides.length <= 1) return;
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionPreference.matches) return;
    const timer = setInterval(() => {
      nextSlide();
    }, autoSlideInterval);

    return () => clearInterval(timer);
  }, [nextSlide, autoSlideInterval, slides.length]);

  return (
    <section className="relative w-full min-h-[72svh] sm:min-h-dvh flex items-center justify-center overflow-hidden bg-neutral-900 select-none">
      {/* Background Slides */}
      {slides.map((slide, index) => {
        const isActive = index === activeIndex;
        return (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-200 ease-in-out motion-reduce:transition-none ${
              isActive ? "opacity-100 z-10" : "opacity-0 pointer-events-none z-0"
            }`}
          >
            {(isActive || loadedSlides.has(index) || (loadedSlides.has(0) && index === (activeIndex + 1) % slides.length)) && <Image
              src={slide.image}
              alt={slide.alt}
              fill
              preload={index === 0}
              fetchPriority={index === 0 ? "high" : "low"}
              loading={index === 0 ? undefined : "eager"}
              onLoad={() => setLoadedSlides((previous) => previous.has(index) ? previous : new Set(previous).add(index))}
              sizes="100vw"
              className="object-cover object-center transform scale-100 transition-transform duration-200 ease-out"
            />}
            {/* Overlay tipis agar teks selalu kontras & terbaca */}
            <div className="absolute inset-0 bg-black/30" />
          </div>
        );
      })}

      {/* Konten Hero di Tengah (Horizontal & Vertikal) */}
      <div className="relative z-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-white flex flex-col items-center justify-center">
        {slides.map((slide, index) => {
          if (index !== activeIndex) return null;
          return (
            <div
              key={slide.id}
              className="flex flex-col items-center animate-scale-in"
            >
              {/* Subjudul kecil */}
              <p className="text-xs sm:text-sm tracking-[0.3em] uppercase text-white/90 font-medium mb-3 sm:mb-4">
                {slide.subtitle}
              </p>

              {/* Judul besar responsif */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-light tracking-wide text-white uppercase sm:capitalize leading-tight mb-8 max-w-3xl drop-shadow-sm">
                {slide.title}
              </h1>

              {/* Tombol CTA plum sudut membulat */}
              <Link
                href={slide.buttonLink}
                className="inline-block bg-plum-900 hover:bg-plum-800 text-white font-medium text-xs sm:text-sm tracking-[0.2em] uppercase px-8 py-3.5 rounded-full transition-all duration-200 ui-press motion-reduce:transition-none shadow-lg border border-plum-700/50"
              >
                {slide.buttonText}
              </Link>
            </div>
          );
        })}
      </div>

      {/* Tombol Navigasi Kiri */}
      <button
        type="button"
        onClick={prevSlide}
        aria-label="Slide Sebelumnya"
        className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 p-2 text-white/60 hover:text-white transition-colors duration-200"
      >
        <ChevronLeft className="w-8 h-8 sm:w-10 sm:h-10 stroke-[1.2]" />
      </button>

      {/* Tombol Navigasi Kanan */}
      <button
        type="button"
        onClick={nextSlide}
        aria-label="Slide Berikutnya"
        className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 p-2 text-white/60 hover:text-white transition-colors duration-200"
      >
        <ChevronRight className="w-8 h-8 sm:w-10 sm:h-10 stroke-[1.2]" />
      </button>

      {/* Indikator Titik (Dots) Slide */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center">
        {slides.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentIndex(index)}
            aria-label={`Ke slide ${index + 1}`}
            aria-current={index === activeIndex ? "true" : undefined}
            className="ui-tap grid place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span aria-hidden="true" className={`h-1.5 rounded-full ${index === activeIndex ? "w-8 bg-white" : "w-2 bg-white/40"}`} />
          </button>
        ))}
      </div>

      {/* Link Cepat ke Katalog Bawah */}
      <Link
        href="#katalog"
        aria-label="Lihat Katalog"
        className="hidden sm:inline-flex absolute bottom-7 right-6 sm:right-10 z-20 items-center gap-1.5 text-white/80 hover:text-white text-xs tracking-widest uppercase transition-colors"
      >
        <span>Katalog Bunga</span>
        <ChevronDown className="w-4 h-4" />
      </Link>
    </section>
  );
}
