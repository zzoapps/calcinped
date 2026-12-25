export function Footer() {
  return (
    <footer className="mt-8 border-t border-border-subtle bg-surface/50 px-4 py-6 text-center text-sm text-ink-muted backdrop-blur-xs">
      <div className="mx-auto max-w-6xl space-y-3">
        <p className="mx-auto max-w-2xl text-xs leading-relaxed text-ink-secondary">
          <strong>Aviso clínico:</strong> Ferramenta de apoio à decisão para profissionais de saúde da
          Atenção Primária à Saúde. Sempre confirme idade, peso atualizado, contraindicações, concentração
          do medicamento disponível e protocolos locais/prescrição vigente antes da administração.
        </p>
        <div className="flex items-center justify-center gap-2">
          <span>Desenvolvido por</span>
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="zzoapps"
            className="h-6 w-auto object-contain invert"
          />
        </div>
      </div>
    </footer>
  );
}
