import { useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Baby,
  CheckCircle2,
  Droplets,
  Pill,
  RotateCcw,
  Scale,
  Stethoscope,
} from 'lucide-react';
import StepHeader from './components/StepHeader.jsx';
import ResultCard from './components/ResultCard.jsx';
import { ShareButton } from './components/ShareButton.jsx';
import { Footer } from './components/Footer.jsx';
import {
  PEDIATRIC_DRUGS,
  formatAgeSummary,
  formatPtBr,
  parsePtBrNumber,
} from './data/pediatricDrugs.js';

const INITIAL_FORM = {
  years: '',
  months: '',
  weight: '',
};

const DRUG_ICONS = {
  'ivermectina-6mg': Pill,
  'solucao-oral-15-40': Droplets,
};

function getQuickBadge(calc) {
  if (calc.status === 'contraindicated') {
    return {
      label: 'Não indicado',
      bg: 'var(--color-risk-red-bg)',
      color: 'var(--color-risk-red)',
      border: '#F2B8B8',
      icon: AlertOctagon,
    };
  }
  if (calc.status === 'warning') {
    return {
      label: calc.primaryValue,
      bg: 'var(--color-risk-orange-bg)',
      color: '#9A4809',
      border: '#F4C59D',
      icon: AlertTriangle,
    };
  }
  if (calc.status === 'ok') {
    return {
      label: calc.primaryValue,
      bg: 'var(--color-risk-green-bg)',
      color: '#3F621D',
      border: '#C5DEA8',
      icon: CheckCircle2,
    };
  }
  return null;
}

export default function App() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [selectedDrugId, setSelectedDrugId] = useState(PEDIATRIC_DRUGS[0].id);
  const resultRef = useRef(null);

  const patient = useMemo(() => {
    const hasYears = form.years !== '';
    const hasMonths = form.months !== '';
    const hasAgeInput = hasYears || hasMonths;
    const yearsNum = hasYears ? Math.max(0, parseInt(form.years, 10) || 0) : 0;
    const monthsNum = hasMonths ? Math.max(0, parseInt(form.months, 10) || 0) : 0;
    const totalMonths = yearsNum * 12 + monthsNum;

    const hasWeightInput = form.weight.trim() !== '';
    const weightKg = parsePtBrNumber(form.weight);

    return {
      hasAgeInput,
      yearsNum,
      monthsNum,
      totalMonths,
      hasWeightInput,
      weightKg,
    };
  }, [form]);

  const drugResults = useMemo(() => {
    return PEDIATRIC_DRUGS.map((drug) => ({
      drug,
      calculation: drug.calculate(patient),
    }));
  }, [patient]);

  const activeEntry =
    drugResults.find((item) => item.drug.id === selectedDrugId) || drugResults[0];

  const handleYearsChange = (e) => {
    const clean = e.target.value.replace(/[^\d]/g, '').slice(0, 2);
    setForm((prev) => ({ ...prev, years: clean }));
  };

  const handleMonthsChange = (e) => {
    const clean = e.target.value.replace(/[^\d]/g, '').slice(0, 2);
    setForm((prev) => ({ ...prev, months: clean }));
  };

  const handleWeightChange = (e) => {
    // Permite dígitos e um único separador decimal (vírgula ou ponto)
    const raw = e.target.value.replace(/[^\d.,]/g, '');
    const normalized = raw.replace(/([.,].*)[.,]/g, '$1');
    setForm((prev) => ({ ...prev, weight: normalized.slice(0, 6) }));
  };

  const handleSelectDrug = (drugId) => {
    setSelectedDrugId(drugId);
    if (window.innerWidth < 1024 && patient.hasWeightInput) {
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setSelectedDrugId(PEDIATRIC_DRUGS[0].id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const weightOutOfRange =
    patient.hasWeightInput &&
    Number.isFinite(patient.weightKg) &&
    (patient.weightKg <= 0 || patient.weightKg > 120);

  const monthsOverEleven = patient.monthsNum >= 12;

  return (
    <div className="flex min-h-screen flex-col">
      {/* Cabeçalho */}
      <header className="sticky top-0 z-30 border-b border-border-subtle/80 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-earth-900 text-white shadow-xs">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-bold leading-tight text-earth-900 sm:text-2xl">
                Calculadora Pediátrica de Doses
              </h1>
              <p className="truncate text-xs font-medium text-ink-secondary sm:text-sm">
                Saúde da Criança · Atenção Primária à Saúde
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="no-print focus-earth inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-xs font-semibold text-earth-900 shadow-xs transition hover:border-earth-700 hover:bg-earth-50 active:scale-[0.98] sm:text-sm"
          >
            <RotateCcw className="h-4 w-4 text-earth-700" />
            <span>Novo Paciente</span>
          </button>
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)] lg:items-start">
          {/* Coluna esquerda — Etapas de entrada */}
          <div className="space-y-5">
            {/* Etapa 1 — Dados da Criança */}
            <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-[0_6px_24px_rgba(12,78,110,0.06)] sm:p-6">
              <StepHeader
                number="1"
                icon={<Baby className="h-4 w-4" />}
                title="Dados da Criança"
                subtitle="Informe idade (anos e meses) e peso atual em quilogramas."
                badge="Obrigatório"
                variant="data"
              />

              {/* Idade lado a lado */}
              <div className="space-y-4">
                <div>
                  <span className="mb-1.5 block text-sm font-semibold text-ink">
                    Idade da criança
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-ink-secondary">
                        Anos
                      </span>
                      <div className="relative">
                        <input
                          id="input-idade-anos"
                          type="text"
                          inputMode="numeric"
                          placeholder="Ex.: 5"
                          value={form.years}
                          onChange={handleYearsChange}
                          className="focus-earth min-h-[50px] w-full rounded-xl border border-border-subtle bg-surface-muted/60 px-3.5 pr-12 text-base font-semibold text-ink transition placeholder:font-normal placeholder:text-ink-muted hover:border-border-strong focus:bg-surface"
                        />
                        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-ink-muted">
                          anos
                        </span>
                      </div>
                    </label>

                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-ink-secondary">
                        Meses
                      </span>
                      <div className="relative">
                        <input
                          id="input-idade-meses"
                          type="text"
                          inputMode="numeric"
                          placeholder="Ex.: 6"
                          value={form.months}
                          onChange={handleMonthsChange}
                          className="focus-earth min-h-[50px] w-full rounded-xl border border-border-subtle bg-surface-muted/60 px-3.5 pr-14 text-base font-semibold text-ink transition placeholder:font-normal placeholder:text-ink-muted hover:border-border-strong focus:bg-surface"
                        />
                        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-ink-muted">
                          meses
                        </span>
                      </div>
                    </label>
                  </div>

                  {/* Conversão automática em meses */}
                  {patient.hasAgeInput && (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-earth-50 px-3 py-2 text-xs">
                      <span className="text-ink-secondary">Idade total convertida:</span>
                      <span className="font-bold text-earth-900">
                        {formatAgeSummary(patient.yearsNum, patient.monthsNum)}
                      </span>
                    </div>
                  )}

                  {monthsOverEleven && (
                    <p className="mt-1.5 text-xs font-medium text-[#9A4809]">
                      Dica: você informou {patient.monthsNum} meses — a conversão total está sendo somada automaticamente ({patient.totalMonths} meses).
                    </p>
                  )}
                </div>

                {/* Peso */}
                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <Scale className="h-4 w-4 text-earth-700" />
                    Peso (kg)
                  </span>
                  <div className="relative">
                    <input
                      id="input-peso-kg"
                      type="text"
                      inputMode="decimal"
                      placeholder="Ex.: 18,5"
                      value={form.weight}
                      onChange={handleWeightChange}
                      className="focus-earth min-h-[52px] w-full rounded-xl border border-border-subtle bg-surface-muted/60 px-4 pr-12 text-lg font-bold text-ink transition placeholder:text-base placeholder:font-normal placeholder:text-ink-muted hover:border-border-strong focus:bg-surface"
                    />
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-ink-muted">
                      kg
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-ink-muted">
                    Aceita números decimais com vírgula ou ponto (ex.: 18,5 ou 18.5).
                  </p>
                  {weightOutOfRange && (
                    <p
                      className="mt-1 text-xs font-semibold"
                      style={{ color: 'var(--color-risk-red)' }}
                    >
                      Verifique o peso informado ({formatPtBr(patient.weightKg, 2)} kg).
                    </p>
                  )}
                </label>
              </div>
            </section>

            {/* Etapa 2 — Medicamentos */}
            <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-[0_6px_24px_rgba(12,78,110,0.06)] sm:p-6">
              <StepHeader
                number="2"
                icon={<Pill className="h-4 w-4" />}
                title="Medicamentos"
                subtitle="Selecione o fármaco para visualizar o cálculo detalhado e alertas de segurança."
                badge={`${PEDIATRIC_DRUGS.length} opções`}
                variant="default"
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {drugResults.map(({ drug, calculation }) => {
                  const isActive = drug.id === activeEntry.drug.id;
                  const DrugIcon = DRUG_ICONS[drug.id] || Pill;
                  const quickBadge = getQuickBadge(calculation);
                  const BadgeIcon = quickBadge?.icon;

                  return (
                    <button
                      key={drug.id}
                      id={`drug-card-${drug.id}`}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleSelectDrug(drug.id)}
                      className={`focus-earth flex flex-col justify-between rounded-2xl border p-4 text-left transition active:scale-[0.99] ${
                        isActive
                          ? 'border-earth-700 bg-earth-50/90 shadow-[0_4px_16px_rgba(0,158,170,0.14)] ring-1 ring-earth-700/30'
                          : 'border-border-subtle bg-surface hover:border-border-strong hover:bg-surface-muted/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                              isActive
                                ? 'bg-earth-700 text-white'
                                : 'bg-earth-100 text-earth-800'
                            }`}
                          >
                            <DrugIcon className="h-4 w-4" />
                          </span>
                          <span className="rounded-full border border-border-subtle bg-surface px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                            {drug.category}
                          </span>
                        </div>

                        <h3 className="mt-3 font-display text-base font-bold leading-tight text-ink">
                          {drug.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-ink-secondary">
                          {drug.presentation}
                        </p>

                        <div className="mt-3 space-y-1 text-[11px] text-ink-muted">
                          <p>
                            <strong className="text-ink-secondary">Regra:</strong>{' '}
                            {drug.doseRuleSummary}
                          </p>
                          <p>
                            <strong className="text-ink-secondary">Segurança:</strong>{' '}
                            {drug.eligibilitySummary}
                          </p>
                        </div>
                      </div>

                      {quickBadge && (
                        <div className="mt-3.5 border-t border-border-subtle/70 pt-2.5">
                          <span
                            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold"
                            style={{
                              backgroundColor: quickBadge.bg,
                              color: quickBadge.color,
                              borderColor: quickBadge.border,
                            }}
                          >
                            <BadgeIcon className="h-3.5 w-3.5 shrink-0" />
                            <span>{quickBadge.label}</span>
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Coluna direita — ResultCard sticky + ShareButton */}
          <aside ref={resultRef} className="scroll-mt-24 lg:sticky lg:top-24">
            <ResultCard
              drug={activeEntry.drug}
              calculation={activeEntry.calculation}
              patient={patient}
            />
            <ShareButton />
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
