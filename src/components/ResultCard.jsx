import { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Info,
  Pill,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { formatAgeSummary, formatPtBr } from '../data/pediatricDrugs.js';

const STATUS_STYLES = {
  ok: {
    headerBg: 'var(--color-risk-green-bg)',
    border: '#C5DEA8',
    accent: 'var(--color-risk-green)',
    badgeBg: '#E1F0CF',
    badgeText: '#3F621D',
    icon: CheckCircle2,
  },
  warning: {
    headerBg: 'var(--color-risk-yellow-bg)',
    border: '#EED27E',
    accent: 'var(--color-risk-orange)',
    badgeBg: 'var(--color-risk-orange-bg)',
    badgeText: '#9A4809',
    icon: AlertTriangle,
  },
  contraindicated: {
    headerBg: 'var(--color-risk-red-bg)',
    border: '#F2B8B8',
    accent: 'var(--color-risk-red)',
    badgeBg: '#FAD8D8',
    badgeText: 'var(--color-risk-red)',
    icon: AlertOctagon,
  },
  incomplete: {
    headerBg: 'var(--color-earth-50)',
    border: 'var(--color-border-subtle)',
    accent: 'var(--color-earth-800)',
    badgeBg: 'var(--color-earth-100)',
    badgeText: 'var(--color-earth-900)',
    icon: Info,
  },
};

export default function ResultCard({
  drug,
  calculation,
  patient,
  onReset,
}) {
  const [copied, setCopied] = useState(false);

  const style = STATUS_STYLES[calculation.status] || STATUS_STYLES.incomplete;
  const StatusIcon = style.icon;

  const canCopy = calculation.status !== 'incomplete';

  const buildRecordText = () => {
    const now = new Date();
    const dateStr = now.toLocaleDateString('pt-BR');
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const ageText = patient.hasAgeInput
      ? formatAgeSummary(patient.yearsNum, patient.monthsNum)
      : 'Não informada';
    const weightText = patient.hasWeightInput && Number.isFinite(patient.weightKg)
      ? `${formatPtBr(patient.weightKg, 2)} kg`
      : 'Não informado';

    const lines = [
      `CALCULADORA PEDIÁTRICA DE DOSES (APS) — ${dateStr} ${timeStr}`,
      `Paciente pediátrico | Idade: ${ageText} | Peso: ${weightText}`,
      `Medicamento: ${drug.name} (${drug.presentation})`,
      ...(calculation.recordLines || []),
      `Referência: ${drug.reference}`,
      'Confirmar avaliação clínica e prescrição/protocolo local antes da administração.',
    ];
    return lines.join('\n');
  };

  const handleCopy = async () => {
    if (!canCopy) return;
    const text = buildRecordText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    }
  };

  if (calculation.status === 'incomplete') {
    return (
      <section
        aria-live="polite"
        className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-center gap-3 text-earth-700">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-earth-100">
            <Pill className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold text-ink">
              Resultado em tempo real
            </h3>
            <p className="truncate text-xs text-ink-muted">
              {drug.name} · {drug.presentation}
            </p>
          </div>
        </div>

        <p className="mt-4 rounded-xl bg-surface-muted px-4 py-3 text-sm leading-relaxed text-ink-secondary">
          {calculation.message || 'Aguardando dados da criança para calcular automaticamente.'}
        </p>

        {/* Resumo rápido dos dados da criança */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-border-subtle bg-surface-muted/60 px-3.5 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Idade total
            </p>
            <p className="mt-0.5 text-sm font-bold text-ink">
              {patient.hasAgeInput
                ? `${patient.totalMonths} ${patient.totalMonths === 1 ? 'mês' : 'meses'}`
                : '—'}
            </p>
            {patient.hasAgeInput && (
              <p className="text-[11px] text-ink-secondary">
                {patient.yearsNum} a · {patient.monthsNum} m
              </p>
            )}
          </div>
          <div className="rounded-xl border border-border-subtle bg-surface-muted/60 px-3.5 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Peso
            </p>
            <p className="mt-0.5 text-sm font-bold text-ink">
              {patient.hasWeightInput && Number.isFinite(patient.weightKg)
                ? `${formatPtBr(patient.weightKg, 2)} kg`
                : '—'}
            </p>
            <p className="text-[11px] text-ink-secondary">
              {patient.hasWeightInput && Number.isFinite(patient.weightKg)
                ? 'Base do cálculo'
                : 'Obrigatório'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="no-print focus-earth mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-3 text-sm font-medium text-ink transition hover:bg-surface-muted"
        >
          <RotateCcw className="h-4 w-4" />
          Limpar / Novo Paciente
        </button>
      </section>
    );
  }

  return (
    <section
      aria-live="polite"
      className="overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-xs"
    >
      {/* Topo semântico com destaque */}
      <div
        className="border-b px-5 py-4 sm:px-6"
        style={{ backgroundColor: style.headerBg, borderColor: style.border }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-secondary">
            <Pill className="h-4 w-4 text-earth-800" />
            <span>Resultado do cálculo</span>
          </div>
          {calculation.badgeText && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
              style={{
                backgroundColor: style.badgeBg,
                color: style.badgeText,
              }}
            >
              <StatusIcon className="h-3.5 w-3.5 shrink-0" />
              {calculation.badgeText}
            </span>
          )}
        </div>

        <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-ink sm:text-xl">
          {drug.name}
        </h3>
        <p className="text-xs font-medium text-ink-secondary">{drug.presentation}</p>
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        {/* Resumo rápido dos dados da criança */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-border-subtle bg-surface-muted px-3.5 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Idade total
            </p>
            <p className="mt-0.5 text-sm font-bold text-ink">
              {patient.hasAgeInput
                ? `${patient.totalMonths} ${patient.totalMonths === 1 ? 'mês' : 'meses'}`
                : '—'}
            </p>
            {patient.hasAgeInput && (
              <p className="text-[11px] text-ink-secondary">
                {patient.yearsNum} a · {patient.monthsNum} m
              </p>
            )}
          </div>
          <div className="rounded-xl border border-border-subtle bg-surface-muted px-3.5 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Peso
            </p>
            <p className="mt-0.5 text-sm font-bold text-ink">
              {patient.hasWeightInput && Number.isFinite(patient.weightKg)
                ? `${formatPtBr(patient.weightKg, 2)} kg`
                : '—'}
            </p>
            <p className="text-[11px] text-ink-secondary">
              {patient.hasWeightInput && Number.isFinite(patient.weightKg)
                ? 'Base do cálculo'
                : 'Obrigatório'}
            </p>
          </div>
        </div>

        {/* Alerta de contraindicação (vermelho) */}
        {calculation.status === 'contraindicated' && (
          <div
            className="rounded-xl border p-4"
            style={{
              backgroundColor: 'var(--color-risk-red-bg)',
              borderColor: '#F2B8B8',
            }}
          >
            <div className="flex items-start gap-3">
              <AlertOctagon
                className="mt-0.5 h-5 w-5 shrink-0"
                style={{ color: 'var(--color-risk-red)' }}
              />
              <div>
                <p
                  className="text-sm font-bold leading-snug"
                  style={{ color: 'var(--color-risk-red)' }}
                >
                  {calculation.alertTitle}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#7F1D1D]">
                  {calculation.alertDetail}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Alerta de teto atingido (amarelo/laranja) */}
        {calculation.status === 'warning' && calculation.alertTitle && (
          <div
            className="rounded-xl border p-3.5"
            style={{
              backgroundColor: 'var(--color-risk-orange-bg)',
              borderColor: '#F4C59D',
            }}
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0"
                style={{ color: 'var(--color-risk-orange)' }}
              />
              <div>
                <p
                  className="text-xs font-bold uppercase tracking-wide"
                  style={{ color: '#9A4809' }}
                >
                  {calculation.alertTitle}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#7C3A06]">
                  {calculation.alertDetail}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Alerta adicional (ex.: < 1 ano na solução oral) */}
        {calculation.extraWarning && (
          <div
            className="rounded-xl border p-3.5"
            style={{
              backgroundColor: 'var(--color-risk-yellow-bg)',
              borderColor: '#EBD17C',
            }}
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert
                className="mt-0.5 h-4 w-4 shrink-0"
                style={{ color: 'var(--color-risk-yellow)' }}
              />
              <p className="text-xs leading-relaxed text-[#6E5103]">
                {calculation.extraWarning}
              </p>
            </div>
          </div>
        )}

        {/* Dose principal em destaque */}
        {calculation.status !== 'incomplete' && calculation.status !== 'contraindicated' && (
          <div
            className="rounded-xl border p-4 text-center sm:p-5"
            style={{
              backgroundColor: calculation.capReached
                ? 'var(--color-risk-yellow-bg)'
                : 'var(--color-earth-50)',
              borderColor: calculation.capReached
                ? '#EBD17C'
                : 'var(--color-border-subtle)',
            }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Dose final recomendada
            </p>
            <p
              className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl"
              style={{
                color: calculation.capReached
                  ? '#9A4809'
                  : 'var(--color-earth-900)',
              }}
            >
              {calculation.primaryValue}
            </p>
            {calculation.secondaryValue && (
              <p className="mt-1.5 text-xs font-medium leading-relaxed text-ink-secondary">
                {calculation.secondaryValue}
              </p>
            )}
          </div>
        )}

        {/* Memória de cálculo / critérios */}
        {calculation.details && calculation.details.length > 0 && (
          <div className="rounded-xl border border-border-subtle bg-surface-muted/60 p-3.5">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              {calculation.status === 'contraindicated'
                ? 'Verificação dos critérios de elegibilidade'
                : 'Memória de cálculo'}
            </p>
            <dl className="space-y-2">
              {calculation.details.map((row) => (
                <div
                  key={row.label}
                  className="flex items-start justify-between gap-3 border-b border-border-subtle/70 pb-1.5 text-xs last:border-b-0 last:pb-0"
                >
                  <dt className="text-ink-secondary">{row.label}</dt>
                  <dd className="flex items-center gap-1.5 text-right font-semibold text-ink">
                    {row.ok === true && (
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: 'var(--color-risk-green)' }}
                      />
                    )}
                    {row.ok === false && (
                      <XCircle
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: 'var(--color-risk-red)' }}
                      />
                    )}
                    <span>{row.value}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {/* Notas clínicas */}
        {calculation.clinicalNotes && calculation.clinicalNotes.length > 0 && (
          <div className="rounded-xl border border-border-subtle bg-surface p-3.5">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-earth-800">
              Orientações de segurança
            </p>
            <ul className="space-y-1.5 text-xs leading-relaxed text-ink-secondary">
              {calculation.clinicalNotes.map((note) => (
                <li key={note} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-earth-700" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Referência */}
        <p className="text-[11px] leading-snug text-ink-muted">
          <strong>Fonte:</strong> {drug.reference}
        </p>

        {/* Ações */}
        <div className="no-print flex flex-col gap-2.5 border-t border-border-subtle pt-4">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!canCopy}
            className={`focus-earth flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-semibold transition active:scale-[0.99] ${
              canCopy
                ? 'bg-earth-700 text-white shadow-xs hover:bg-earth-800'
                : 'cursor-not-allowed border border-border-subtle bg-surface-muted text-ink-muted'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                <span>Resumo copiado para o prontuário!</span>
              </>
            ) : (
              <>
                <ClipboardCopy className="h-4 w-4" />
                <span>Copiar resumo para prontuário</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="focus-earth flex w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-3 text-sm font-medium text-ink transition hover:bg-surface-muted"
          >
            <RotateCcw className="h-4 w-4" />
            Limpar / Novo Paciente
          </button>
        </div>
      </div>
    </section>
  );
}
