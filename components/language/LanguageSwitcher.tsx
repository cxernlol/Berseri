"use client";

import { useLanguage } from "@/components/language/LanguageProvider";

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <div role="group" aria-label="Language" className="inline-flex rounded-full border border-plum-200 bg-white p-1">
      {(["id", "en"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={language === option}
          onClick={() => setLanguage(option)}
          className={`min-w-9 rounded-full px-2.5 py-1.5 text-[10px] font-bold tracking-wide transition-colors ${language === option ? "bg-plum-900 text-white" : "text-plum-800 hover:bg-plum-50"}`}
        >
          {option.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
