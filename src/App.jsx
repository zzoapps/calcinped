import { useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Droplets,
  GlassWater,
  Pill,
  RotateCcw,
  Scale,
  Search,
  ShieldPlus,
  Sparkles,
  Stethoscope,
  Thermometer,
  X,
} from 'lucide-react';
import StepHeader from './components/StepHeader.jsx';
import ResultCard from './components/ResultCard.jsx';
import HamburgerMenu from './components/HamburgerMenu.jsx';
import { ShareButton } from './components/ShareButton.jsx';
import { Footer } from './components/Footer.jsx';
import {
  DRUG_CATEGORIES,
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

const CATEGORY_ICONS = {
  Antiparasitário: Pill,
  'Analgésico / Antitérmico': Thermometer,
  'Hidratação Oral': GlassWater,
  Suplementação: Sparkles,
  'Tópico / Boca e Pele': ShieldPlus,
};

const DRUG_ICONS = {
  'solucao-oral-15-40': Droplets,
  'metronidazol-amebiase': Droplets,
  'paracetamol-gotas-200': Thermometer,
  'dipirona-gotas-500': Thermometer,
  'ibuprofeno-gotas-50': Thermometer,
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

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export default function App() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [selectedDrugId, setSelectedDrugId] = useState(PEDIATRIC_DRUGS[0].id);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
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

  const filteredDrugResults = useMemo(() => {
    const q = normalizeText(searchQuery.trim());
    return drugResults.filter(({ drug }) => {
      if (activeCategory !== 'all' && drug.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = normalizeText(
        [
          drug.name,
          drug.shortName,
          drug.presentation,
          drug.category,
          drug.doseRuleSummary,
          ...(drug.indications || []),
        ].join(' ')
      );
      return haystack.includes(q);
    });
  }, [drugResults, activeCategory, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts = { all: PEDIATRIC_DRUGS.length };
    for (const drug of PEDIATRIC_DRUGS) {
      counts[drug.category] = (counts[drug.category] || 0) + 1;
    }
    return counts;
  }, []);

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
    const raw = e.target.value.replace(/[^\d.,]/g, '');
    const normalized = raw.replace(/([.,].*)[.,]/g, '$1');
    setForm((prev) => ({ ...prev, weight: normalized.slice(0, 6) }));
  };

  const handleSelectDrug = (drugId) => {
    setSelectedDrugId(drugId);
    if (window.innerWidth < 1024) {
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setSelectedDrugId(PEDIATRIC_DRUGS[0].id);
    setActiveCategory('all');
    setSearchQuery('');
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
      <header className="no-print sticky top-0 z-30 bg-gradient-to-r from-[#3CB3B6] via-[#2C8DB0] to-[#1B6FAF] text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <HamburgerMenu currentApp="calcinped" />
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/20 text-white backdrop-blur-xs">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-bold leading-tight text-white sm:text-xl">
                Calculadora Pediátrica de Doses
              </h1>
              <p className="truncate text-xs text-white/85">
                Saúde da Criança · Atenção Primária à Saúde
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="focus-earth inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/25 bg-[#009EAA] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#008995]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Novo Paciente</span>
          </button>
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-7">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Coluna esquerda — Etapas de entrada */}
          <div className="space-y-5 lg:col-span-7">
            {/* Etapa 1 — Dados da Criança */}
            <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs sm:p-6">
              <StepHeader
                number="1"
                title="Dados da Criança"
                subtitle="Informe idade (anos e meses) e peso atual em quilogramas."
                badge="Obrigatório"
                variant="data"
              />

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
                          className="focus-earth min-h-[48px] w-full rounded-xl border border-border-strong bg-surface px-3.5 pr-12 text-base font-semibold text-ink transition placeholder:font-normal placeholder:text-ink-muted"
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
                          className="focus-earth min-h-[48px] w-full rounded-xl border border-border-strong bg-surface px-3.5 pr-14 text-base font-semibold text-ink transition placeholder:font-normal placeholder:text-ink-muted"
                        />
                        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-ink-muted">
                          meses
                        </span>
                      </div>
                    </label>
                  </div>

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
                      className="focus-earth h-12 w-full rounded-xl border border-border-strong bg-surface px-4 pr-12 text-base font-semibold text-ink transition placeholder:font-normal placeholder:text-ink-muted"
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

            {/* Etapa 2 — Medicamentos do Protocolo */}
            <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs sm:p-6">
              <StepHeader
                number="2"
                title="Medicamentos do Protocolo"
                subtitle="Filtre por categoria ou busque por nome ou indicação clínica."
                badge={`${filteredDrugResults.length} de ${PEDIATRIC_DRUGS.length}`}
                variant="default"
              />

              {/* Busca + Categorias */}
              <div className="mb-4 space-y-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="input-busca-medicamento"
                    type="text"
                    placeholder="Buscar medicamento ou indicação (ex.: febre, piolho, giardíase)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="focus-earth min-h-[44px] w-full rounded-xl border border-border-strong bg-surface pl-10 pr-9 text-sm text-ink transition placeholder:text-ink-muted"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Limpar busca"
                      className="focus-earth absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-muted transition hover:bg-earth-100 hover:text-earth-900"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div
                  className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
                  role="tablist"
                  aria-label="Filtrar por categoria"
                >
                  {DRUG_CATEGORIES.map((cat) => {
                    const isSelected = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActiveCategory(cat.id)}
                        className={`focus-earth inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                          isSelected
                            ? 'border-earth-700 bg-earth-700 text-white shadow-xs'
                            : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:bg-surface-muted'
                        }`}
                      >
                        <span>{cat.label}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                            isSelected
                              ? 'bg-white/20 text-white'
                              : 'bg-surface-muted text-ink-secondary'
                          }`}
                        >
                          {categoryCounts[cat.id] || 0}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Lista de cards */}
              {filteredDrugResults.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border-strong bg-surface-muted/50 px-4 py-8 text-center">
                  <p className="text-sm font-semibold text-ink">
                    Nenhum medicamento encontrado
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Tente outro termo ou limpe os filtros de categoria.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('all');
                    }}
                    className="focus-earth mt-3 inline-flex items-center gap-1.5 rounded-xl bg-earth-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-earth-800"
                  >
                    Mostrar todos ({PEDIATRIC_DRUGS.length})
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {filteredDrugResults.map(({ drug, calculation }) => {
                    const isActive = drug.id === activeEntry.drug.id;
                    const DrugIcon =
                      DRUG_ICONS[drug.id] || CATEGORY_ICONS[drug.category] || Pill;
                    const quickBadge = getQuickBadge(calculation);
                    const BadgeIcon = quickBadge?.icon;

                    return (
                      <button
                        key={drug.id}
                        id={`drug-card-${drug.id}`}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => handleSelectDrug(drug.id)}
                        className={`focus-earth flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                          isActive
                            ? 'border-earth-700 bg-earth-50/90'
                            : 'border-border-subtle bg-white hover:border-border-strong hover:bg-surface-muted/70'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
                                isActive
                                  ? 'border-earth-700 bg-earth-700 text-white'
                                  : 'border-[#C5D8E5] bg-[#F4F9FC] text-[#2C8DB0]'
                              }`}
                            >
                              <DrugIcon className="h-4 w-4" />
                            </span>
                            <span className="max-w-[65%] truncate rounded-full border border-border-subtle bg-surface px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                              {drug.category}
                            </span>
                          </div>

                          <h3 className="mt-3 font-display text-base font-bold leading-tight text-ink">
                            {drug.name}
                          </h3>
                          <p className="mt-0.5 text-xs text-ink-secondary">
                            {drug.presentation}
                          </p>

                          <div className="mt-2.5 space-y-1 text-[11px] text-ink-muted">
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
                          <div className="mt-3 border-t border-border-subtle/70 pt-2.5">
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
              )}
            </section>
          </div>

          {/* Coluna direita — ResultCard sticky + ShareButton */}
          <aside ref={resultRef} className="scroll-mt-24 lg:sticky lg:top-20 lg:col-span-5">
            <ResultCard
              drug={activeEntry.drug}
              calculation={activeEntry.calculation}
              patient={patient}
              onReset={handleReset}
            />
            <ShareButton />
          </aside>
        </div>
      </main>

      <footer className="mt-8 border-t border-border-subtle bg-surface-muted/50">
        <div className="mx-auto max-w-6xl px-4 py-4 text-center text-xs leading-relaxed text-ink-muted sm:px-6">
          <strong>Aviso clínico:</strong> Ferramenta de apoio à decisão para profissionais de saúde da
          Atenção Primária à Saúde. Sempre confirme idade, peso atualizado, contraindicações, concentração
          do medicamento disponível e protocolos locais/prescrição vigente antes da administração.
        </div>
      </footer>
      <Footer />
    </div>
  );
}
