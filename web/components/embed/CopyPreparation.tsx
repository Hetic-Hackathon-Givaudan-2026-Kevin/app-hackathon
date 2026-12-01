'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

/**
 * « Le commercial doit pouvoir copier son contenu » (§10.4).
 *
 * Le texte est composé au moment du clic à partir de ce que la page affiche :
 * aucune seconde version de la préparation ne traîne dans le code.
 */
export default function CopyPreparation({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Le presse-papiers peut être refusé dans un cadre tiers : on ne
      // prétend pas avoir copié.
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] text-[#667085] transition-colors hover:text-[#172033]"
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
      {copied ? 'Copié' : 'Copier la préparation'}
    </button>
  );
}
