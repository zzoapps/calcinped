import { useState } from 'react';
import { Share2, Check } from 'lucide-react';

export function ShareButton() {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const url = window.location.href;
    const text = 'Calculadora Pediátrica de Doses (APS) — Saúde da Criança:';

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Calculadora Pediátrica de Doses (APS)',
          text,
          url,
        });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Copie o link para compartilhar:', url);
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className="no-print focus-earth mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-earth-700 px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-earth-800 active:scale-[0.99]"
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-white" />
          <span>Link copiado!</span>
        </>
      ) : (
        <>
          <Share2 className="h-4 w-4" />
          <span>Compartilhar calculadora</span>
        </>
      )}
    </button>
  );
}
