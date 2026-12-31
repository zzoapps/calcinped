/**
 * Regras de cálculo pediátrico isoladas — Calculadora Pediátrica de Doses (APS)
 *
 * Referência clínica completa:
 * Protocolo de Enfermagem/PREFPOA N° 6/2024 — Saúde da Criança e do Adolescente.
 * Portaria nº 29936128/2024, publicada no Diário Oficial de Porto Alegre (DOPA)
 * em 13 de setembro de 2024.
 *
 * IMPORTANTE — Segurança clínica:
 * Todos os medicamentos dependentes de peso possuem teto máximo absoluto por dose
 * e/ou por dia, independentemente do peso da criança.
 */

export const PROTOCOL_CITATION =
  'Elaborado conforme Protocolo de Enfermagem/PREFPOA N° 6/2024. Portaria nº 29936128/2024, publicada no Diário Oficial de Porto Alegre (DOPA) em 13 de setembro de 2024.';

export function formatPtBr(value, maxDecimals = 2, minDecimals = 0) {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: maxDecimals,
  }).format(value);
}

export function formatTabletsLabel(tablets) {
  const formatted = formatPtBr(tablets, 1, 0);
  const unit = tablets < 2 ? 'comprimido' : 'comprimidos';
  return `${formatted} ${unit}`;
}

export function formatDropsLabel(drops) {
  const formatted = formatPtBr(drops, 1, 0);
  const unit = drops < 2 ? 'gota' : 'gotas';
  return `${formatted} ${unit}`;
}

export function formatLiters(ml) {
  const liters = ml / 1000;
  return `${formatPtBr(liters, 2)} ${liters < 2 ? 'litro' : 'litros'}`;
}

export function formatAgeLabel(years, months) {
  const totalMonths =
    (Number.isFinite(years) ? Math.max(0, Math.floor(years)) : 0) * 12 +
    (Number.isFinite(months) ? Math.max(0, Math.floor(months)) : 0);

  const y = Math.floor(totalMonths / 12);
  const m = totalMonths % 12;

  if (y === 0 && m === 0) return '0 meses';

  const parts = [];
  if (y > 0) parts.push(`${y} ${y === 1 ? 'ano' : 'anos'}`);
  if (m > 0) parts.push(`${m} ${m === 1 ? 'mês' : 'meses'}`);
  return parts.join(' e ');
}

export function parsePtBrNumber(raw) {
  if (raw === '' || raw === null || raw === undefined) return NaN;
  const normalized = String(raw).trim().replace(',', '.');
  if (!/^\d*\.?\d*$/.test(normalized) || normalized === '.') return NaN;
  return Number(normalized);
}

export const DRUG_CATEGORIES = [
  { id: 'all', label: 'Todos' },
  { id: 'Antiparasitário', label: 'Antiparasitários' },
  { id: 'Analgésico / Antitérmico', label: 'Febre e Dor' },
  { id: 'Hidratação Oral', label: 'Diarreia / SRO' },
  { id: 'Suplementação', label: 'Suplementação' },
  { id: 'Tópico / Boca e Pele', label: 'Boca e Pele' },
];

export const PEDIATRIC_DRUGS = [
  /* ======================================================================
   * ANTIPARASITÁRIOS (Quadro 37, pág. 89 · Quadro 34, pág. 87 · Q.44, p.101)
   * ====================================================================== */
  {
    id: 'ivermectina-6mg',
    name: 'Ivermectina 6 mg',
    shortName: 'Ivermectina',
    presentation: 'Comprimidos de 6 mg (6.000 mcg)',
    route: 'Via oral',
    category: 'Antiparasitário',
    doseRuleSummary: '200 mcg/kg · arred. 0,5 cp · máx. 3 cp (18 mg)',
    eligibilitySummary: 'Idade ≥ 5 anos e peso ≥ 15 kg · Teto: 3 comprimidos',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadro 37 (pág. 89) e Quadro 44 (pág. 101)',
    indications: [
      'Ascaridíase (dose única)',
      'Tricuríase (dose única)',
      'Estrongiloidíase (dose única ou por 2 dias)',
      'Larva migrans (dose única — avaliar critérios)',
    ],
    calculate({ totalMonths, yearsNum, monthsNum, weightKg, hasAgeInput, hasWeightInput }) {
      const MIN_AGE_MONTHS = 60;
      const MIN_WEIGHT_KG = 15;
      const MCG_PER_KG = 200;
      const MCG_PER_TABLET = 6000;
      const MAX_TABLETS = 3; // 18 mg teto absoluto por dose única

      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return { status: 'incomplete', message: 'Informe o peso da criança para calcular a dose.' };
      }

      if (!hasAgeInput) {
        return { status: 'incomplete', message: 'Informe a idade (anos e/ou meses) para validar a elegibilidade.' };
      }

      const meetsAge = totalMonths >= MIN_AGE_MONTHS;
      const meetsWeight = weightKg >= MIN_WEIGHT_KG;

      if (!meetsAge || !meetsWeight) {
        const failedReasons = [];
        if (!meetsAge) {
          failedReasons.push(`idade atual de ${formatAgeLabel(yearsNum, monthsNum)} (mínimo: 5 anos)`);
        }
        if (!meetsWeight) {
          failedReasons.push(`peso atual de ${formatPtBr(weightKg, 2)} kg (mínimo: 15 kg)`);
        }

        return {
          status: 'contraindicated',
          eligible: false,
          badgeText: 'Não indicado',
          alertTitle: 'Não indicado (exige idade ≥ 5 anos e peso ≥ 15 kg)',
          alertDetail: `Critério não atendido: ${failedReasons.join(' e ')}. Avaliar alternativa terapêutica ou encaminhar para avaliação médica.`,
          primaryValue: 'Contraindicado',
          secondaryValue: 'Não administrar com os critérios atuais',
          details: [
            { label: 'Idade informada', value: formatAgeLabel(yearsNum, monthsNum), ok: meetsAge },
            { label: 'Peso informado', value: `${formatPtBr(weightKg, 2)} kg`, ok: meetsWeight },
            { label: 'Critério de idade', value: '≥ 5 anos', ok: meetsAge },
            { label: 'Critério de peso', value: '≥ 15 kg', ok: meetsWeight },
          ],
          copyText: 'Ivermectina 6 mg: não indicado (exige idade ≥ 5 anos e peso ≥ 15 kg).',
        };
      }

      const rawDoseMcg = weightKg * MCG_PER_KG;
      const rawTablets = weightKg / 30;
      const roundedRaw = Math.round(rawTablets * 2) / 2;
      const capReached = roundedRaw > MAX_TABLETS;
      const roundedTablets = capReached ? MAX_TABLETS : roundedRaw;
      const finalDoseMcg = roundedTablets * MCG_PER_TABLET;
      const finalDoseMg = finalDoseMcg / 1000;
      const tabletsLabel = formatTabletsLabel(roundedTablets);
      const effectiveMcgPerKg = finalDoseMcg / weightKg;

      return {
        status: capReached ? 'warning' : 'ok',
        eligible: true,
        capReached,
        badgeText: capReached ? 'Dose máxima (teto) atingida' : 'Indicado · Dose calculada',
        alertTitle: capReached ? 'Dose máxima (teto) atingida — 3 comprimidos (18 mg)' : null,
        alertDetail: capReached
          ? `O cálculo por peso (${formatPtBr(rawTablets, 2)} cp) ultrapassou o teto absoluto de segurança e foi travado em 3 comprimidos (18 mg / 18.000 mcg).`
          : null,
        primaryValue: tabletsLabel,
        primaryUnit: 'Ivermectina 6 mg',
        secondaryValue: capReached
          ? `Limitada ao teto de 18.000 mcg (18 mg)`
          : `Dose teórica: ${formatPtBr(rawDoseMcg, 0)} mcg (${formatPtBr(rawTablets, 2)} cp) → ajustada para ${formatPtBr(finalDoseMcg, 0)} mcg (${formatPtBr(finalDoseMg, 1)} mg)`,
        details: [
          { label: 'Dose teórica (200 mcg/kg)', value: `${formatPtBr(rawDoseMcg, 0)} mcg` },
          { label: 'Fórmula em comprimidos', value: `${formatPtBr(weightKg, 2)} ÷ 30 = ${formatPtBr(rawTablets, 2)} cp` },
          { label: 'Teto absoluto de segurança', value: '3 comprimidos (18 mg)', ok: !capReached },
          { label: 'Dose final administrada', value: `${tabletsLabel} (${formatPtBr(finalDoseMcg, 0)} mcg · ${formatPtBr(effectiveMcgPerKg, 0)} mcg/kg)` },
        ],
        clinicalNotes: [
          'Administrar somente comprimidos inteiros ou metades (6 mg = 6.000 mcg; ½ cp = 3.000 mcg).',
          'Posologia conforme parasitose: dose única (ascaridíase/tricuríase/larva migrans) ou por 2 dias (estrongiloidíase).',
          'Confirmar ausência de contraindicações clínicas e seguir prescrição/protocolo local vigente.',
        ],
        copyText: `Administrar ${tabletsLabel} de Ivermectina 6 mg por via oral, em dose única (ou 1 vez ao dia por 2 dias em estrongiloidíase, conforme indicação).`,
      };
    },
  },
  {
    id: 'solucao-oral-15-40',
    name: 'Solução Oral (15 mg / 40 mL)',
    shortName: 'Metronidazol (Giard.)',
    presentation: 'Metronidazol suspensão oral 40 mg/mL (15 mg/kg)',
    route: 'Via oral',
    category: 'Antiparasitário',
    doseRuleSummary: 'Peso × 0,375 mL · teto 6,25 mL (250 mg)',
    eligibilitySummary: 'Teto: 6,25 mL (250 mg) · Contraindicado < 1 ano',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadro 37 (pág. 89)',
    indications: [
      'Giardíase (15 mg/kg/dia, 3×/dia, por 5 a 7 dias)',
      'Cálculo padrão em mL com teto de segurança (250 mg)',
    ],
    calculate({ totalMonths, weightKg, hasAgeInput, hasWeightInput }) {
      const FACTOR_ML_PER_KG = 0.375;
      const MAX_VOLUME_ML = 6.25;
      const MAX_DOSE_MG = 250;
      const MG_PER_ML = 40;

      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return { status: 'incomplete', message: 'Informe o peso da criança para calcular o volume em mL.' };
      }

      const rawVolumeMl = weightKg * FACTOR_ML_PER_KG;
      const rawDoseMg = weightKg * 15;
      const capReached = rawVolumeMl > MAX_VOLUME_ML;
      const finalVolumeMl = capReached ? MAX_VOLUME_ML : rawVolumeMl;
      const finalDoseMg = capReached ? MAX_DOSE_MG : rawVolumeMl * MG_PER_ML;
      const underOneYearWarning = hasAgeInput && totalMonths < 12;

      return {
        status: capReached ? 'warning' : 'ok',
        eligible: true,
        capReached,
        badgeText: capReached ? 'Dose máxima (teto) atingida' : 'Dentro da faixa segura',
        alertTitle: capReached ? 'Dose máxima (teto) atingida — 6,25 mL (250 mg)' : null,
        alertDetail: capReached
          ? `O volume calculado (${formatPtBr(rawVolumeMl, 2)} mL / ${formatPtBr(rawDoseMg, 1)} mg) ultrapassou o limite de segurança e foi travado em 6,25 mL (250 mg).`
          : null,
        extraWarning: underOneYearWarning
          ? 'Atenção à idade (< 1 ano): no protocolo de referência (Quadro 37, pág. 89), metronidazol suspensão 40 mg/mL é contraindicado abaixo de 1 ano.'
          : null,
        primaryValue: `${formatPtBr(finalVolumeMl, 2)} mL`,
        primaryUnit: 'Solução Oral (15 mg / 40 mL)',
        secondaryValue: capReached
          ? `Equivalente ao teto de 250 mg (valor bruto: ${formatPtBr(rawVolumeMl, 2)} mL)`
          : `Equivalente a ${formatPtBr(finalDoseMg, 1)} mg (fórmula: ${formatPtBr(weightKg, 2)} × 0,375 mL)`,
        details: [
          { label: 'Fórmula aplicada', value: `${formatPtBr(weightKg, 2)} kg × 15 ÷ 40` },
          { label: 'Volume calculado (bruto)', value: `${formatPtBr(rawVolumeMl, 2)} mL` },
          { label: 'Teto de segurança', value: '6,25 mL (250 mg)', ok: !capReached },
          { label: 'Dose final recomendada', value: `${formatPtBr(finalVolumeMl, 2)} mL (${formatPtBr(finalDoseMg, 1)} mg)` },
        ],
        clinicalNotes: [
          'Usar seringa dosadora graduada em mL para maior precisão na administração pediátrica.',
          'No Quadro 37, metronidazol 15 mg/kg/dia para giardíase é fracionado em 3×/dia (máx. 250 mg/dose), por 5 a 7 dias.',
          'Confirmar concentração exata do frasco disponível na unidade.',
        ],
        copyText: `Administrar ${formatPtBr(finalVolumeMl, 2)} mL de Metronidazol suspensão oral 40 mg/mL por via oral, de 8 em 8 horas, por 5 a 7 dias.`,
      };
    },
  },
  {
    id: 'metronidazol-amebiase',
    name: 'Metronidazol — Amebíase',
    shortName: 'Metronidazol (Ameb.)',
    presentation: 'Suspensão oral 40 mg/mL (ou cp 250 mg)',
    route: 'Via oral',
    category: 'Antiparasitário',
    doseRuleSummary: '50 mg/kg/dia em 3×/dia · teto 750 mg (18,75 mL)/dose',
    eligibilitySummary: 'Teto: 18,75 mL/dose (2.250 mg/dia) · Contraindicado < 1 ano',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadro 34 (pág. 87) e Quadro 37 (pág. 89)',
    indications: ['Amebíase intestinal (Entamoeba histolytica)'],
    calculate({ totalMonths, yearsNum, monthsNum, weightKg, hasAgeInput, hasWeightInput }) {
      const MG_PER_KG_DAY = 50;
      const MG_PER_ML = 40;
      const DOSES_PER_DAY = 3;
      const MAX_DOSE_MG = 750;
      const MAX_DAILY_MG = MAX_DOSE_MG * DOSES_PER_DAY; // 2.250 mg/dia

      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return { status: 'incomplete', message: 'Informe o peso da criança para calcular a dose.' };
      }
      if (!hasAgeInput) {
        return { status: 'incomplete', message: 'Informe a idade para verificar a faixa etária.' };
      }

      if (totalMonths < 12) {
        return {
          status: 'contraindicated',
          eligible: false,
          badgeText: 'Não indicado',
          alertTitle: 'Contraindicado abaixo de 1 ano de idade',
          alertDetail: `Idade informada: ${formatAgeLabel(yearsNum, monthsNum)}. Segundo o Quadro 37, o metronidazol é contraindicado em menores de 1 ano.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: formatAgeLabel(yearsNum, monthsNum), ok: false },
            { label: 'Critério mínimo', value: '≥ 1 ano', ok: false },
          ],
          copyText: 'Metronidazol suspensão oral 40 mg/mL (amebíase): contraindicado em menores de 1 ano.',
        };
      }

      const rawDailyMg = weightKg * MG_PER_KG_DAY;
      const capReached = rawDailyMg > MAX_DAILY_MG;
      const dailyMg = capReached ? MAX_DAILY_MG : rawDailyMg;
      const dailyMl = dailyMg / MG_PER_ML;
      const doseMg = dailyMg / DOSES_PER_DAY;
      const doseMl = dailyMl / DOSES_PER_DAY;

      return {
        status: capReached ? 'warning' : 'ok',
        eligible: true,
        capReached,
        badgeText: capReached ? 'Dose máxima (teto) atingida' : 'Indicado · 3× ao dia',
        alertTitle: capReached ? 'Dose máxima (teto) atingida — 18,75 mL (750 mg) por dose' : null,
        alertDetail: capReached
          ? `O cálculo por peso (${formatPtBr(rawDailyMg / DOSES_PER_DAY, 0)} mg/dose) ultrapassou o teto máximo seguro de 750 mg/dose (2.250 mg/dia) e foi travado.`
          : null,
        primaryValue: `${formatPtBr(doseMl, 2)} mL / dose`,
        secondaryValue: `${formatPtBr(doseMg, 0)} mg/dose de 8/8h (${formatPtBr(dailyMl, 2)} mL / ${formatPtBr(dailyMg, 0)} mg/dia)`,
        details: [
          { label: 'Dose diária (50 mg/kg/dia)', value: `${formatPtBr(dailyMg, 0)} mg/dia (${formatPtBr(dailyMl, 2)} mL/dia)` },
          { label: 'Dose por tomada (3×/dia)', value: `${formatPtBr(doseMg, 0)} mg (${formatPtBr(doseMl, 2)} mL)` },
          { label: 'Teto absoluto de segurança', value: '750 mg/dose (18,75 mL)', ok: !capReached },
          { label: 'Duração (Quadro 37)', value: '7 a 10 dias' },
        ],
        clinicalNotes: [
          'Usar na amebíase (trofozoítos de E. histolytica ou falha no tratamento de disenteria por Shigella sp.).',
          'Teto máximo absoluto aplicado: 750 mg/dose (2.250 mg/dia).',
        ],
        copyText: `Administrar ${formatPtBr(doseMl, 2)} mL de Metronidazol suspensão oral 40 mg/mL por via oral, de 8 em 8 horas, por 7 a 10 dias.`,
      };
    },
  },
  {
    id: 'albendazol-padrao',
    name: 'Albendazol — Dose Fixa',
    shortName: 'Albendazol (400 mg)',
    presentation: 'Suspensão 40 mg/mL ou comprimido 400 mg',
    route: 'Via oral',
    category: 'Antiparasitário',
    doseRuleSummary: '≥ 2 anos: 400 mg (10 mL ou 1 cp)',
    eligibilitySummary: 'Contraindicado abaixo de 2 anos',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadro 37 (pág. 89)',
    indications: [
      'Ascaridíase (dose única)',
      'Tricuríase (dose única)',
      'Estrongiloidíase (1×/dia por 3 dias)',
    ],
    calculate({ totalMonths, yearsNum, monthsNum, hasAgeInput }) {
      if (!hasAgeInput) {
        return { status: 'incomplete', message: 'Informe a idade da criança para validar a indicação.' };
      }

      if (totalMonths < 24) {
        return {
          status: 'contraindicated',
          eligible: false,
          badgeText: 'Não indicado',
          alertTitle: 'Contraindicado abaixo de 2 anos de idade',
          alertDetail: `Idade informada: ${formatAgeLabel(yearsNum, monthsNum)}. Segundo o Quadro 37, albendazol é contraindicado em menores de 2 anos.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: formatAgeLabel(yearsNum, monthsNum), ok: false },
            { label: 'Critério mínimo', value: '≥ 2 anos', ok: false },
          ],
          copyText: 'Albendazol 400 mg: contraindicado em menores de 2 anos.',
        };
      }

      return {
        status: 'ok',
        eligible: true,
        badgeText: 'Indicado · Dose fixa',
        primaryValue: '10 mL (ou 1 cp)',
        secondaryValue: '400 mg de Albendazol por dose (1× ao dia)',
        details: [
          { label: 'Suspensão 40 mg/mL', value: '10 mL' },
          { label: 'Comprimido 400 mg', value: '1 comprimido' },
          { label: 'Ascaridíase / Tricuríase', value: 'Dose única' },
          { label: 'Estrongiloidíase', value: '1×/dia por 3 dias' },
        ],
        clinicalNotes: [
          'Comprimido mastigável ou suspensão oral (agitar antes de usar).',
          'Dose máxima diária fixa de 400 mg.',
        ],
        copyText: 'Administrar 10 mL (ou 1 comprimido de 400 mg) de Albendazol por via oral, em dose única (ou 1 vez ao dia por 3 dias em estrongiloidíase).',
      };
    },
  },
  {
    id: 'albendazol-giardiase',
    name: 'Albendazol — Giardíase',
    shortName: 'Albendazol (Giard.)',
    presentation: 'Suspensão 40 mg/mL ou comprimido 400 mg',
    route: 'Via oral',
    category: 'Antiparasitário',
    doseRuleSummary: '10 a 15 mg/kg/dia · máx. 400 mg/dia (5 dias)',
    eligibilitySummary: 'Teto: 10 mL (400 mg/dia) · Contraindicado < 2 anos',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadro 37 (pág. 89)',
    indications: ['Giardíase (Giardia lamblia) — por 5 dias'],
    calculate({ totalMonths, yearsNum, monthsNum, weightKg, hasAgeInput, hasWeightInput }) {
      const MAX_MG = 400;
      const MG_PER_ML = 40;

      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return { status: 'incomplete', message: 'Informe o peso da criança para calcular a dose.' };
      }
      if (!hasAgeInput) {
        return { status: 'incomplete', message: 'Informe a idade da criança para validar a elegibilidade.' };
      }
      if (totalMonths < 24) {
        return {
          status: 'contraindicated',
          eligible: false,
          badgeText: 'Não indicado',
          alertTitle: 'Contraindicado abaixo de 2 anos de idade',
          alertDetail: `Idade informada: ${formatAgeLabel(yearsNum, monthsNum)}. O Quadro 37 contraindica albendazol em menores de 2 anos.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: formatAgeLabel(yearsNum, monthsNum), ok: false },
            { label: 'Critério mínimo', value: '≥ 2 anos', ok: false },
          ],
          copyText: 'Albendazol (giardíase): contraindicado em menores de 2 anos.',
        };
      }

      const rawMinMg = weightKg * 10;
      const rawMaxMg = weightKg * 15;
      const minMg = Math.min(rawMinMg, MAX_MG);
      const maxMg = Math.min(rawMaxMg, MAX_MG);
      const capReached = rawMaxMg > MAX_MG;
      const minMl = minMg / MG_PER_ML;
      const maxMl = maxMg / MG_PER_ML;

      const valueLabel =
        minMl === maxMl
          ? `${formatPtBr(maxMl, 2)} mL / dia`
          : `${formatPtBr(minMl, 2)} a ${formatPtBr(maxMl, 2)} mL / dia`;

      const copyDose =
        minMl === maxMl
          ? `${formatPtBr(maxMl, 2)} mL`
          : `${formatPtBr(minMl, 2)} a ${formatPtBr(maxMl, 2)} mL`;

      return {
        status: capReached ? 'warning' : 'ok',
        eligible: true,
        capReached,
        badgeText: capReached ? 'Dose máxima (teto) atingida' : 'Dentro da faixa segura',
        alertTitle: capReached ? 'Dose máxima diária (teto) atingida — 10 mL (400 mg)' : null,
        alertDetail: capReached
          ? 'A faixa calculada atingiu ou ultrapassou o teto de 400 mg/dia (10 mL/dia da suspensão 40 mg/mL).'
          : null,
        primaryValue: valueLabel,
        secondaryValue:
          minMg === maxMg
            ? 'Travado no teto de 400 mg/dia (1 cp ou 10 mL) por 5 dias'
            : `${formatPtBr(minMg, 0)} a ${formatPtBr(maxMg, 0)} mg/dia por 5 dias`,
        details: [
          { label: 'Dose mínima (10 mg/kg/dia)', value: `${formatPtBr(minMg, 0)} mg (${formatPtBr(minMl, 2)} mL)` },
          { label: 'Dose máxima (15 mg/kg/dia)', value: `${formatPtBr(maxMg, 0)} mg (${formatPtBr(maxMl, 2)} mL)` },
          { label: 'Teto diário (Quadro 37)', value: '400 mg/dia (10 mL)', ok: !capReached },
          { label: 'Duração', value: '5 dias' },
        ],
        clinicalNotes: [
          'Alternativa eficaz à giardíase em crianças ≥ 2 anos (taxa de cura ≥ 80%).',
        ],
        copyText: `Administrar ${copyDose} de Albendazol suspensão 40 mg/mL por via oral, 1 vez ao dia, por 5 dias.`,
      };
    },
  },
  {
    id: 'albendazol-teniase',
    name: 'Albendazol — Teníase',
    shortName: 'Albendazol (Teníase)',
    presentation: 'Suspensão 40 mg/mL ou comprimido 400 mg',
    route: 'Via oral',
    category: 'Antiparasitário',
    doseRuleSummary: '< 10 kg: 200 mg/dia · ≥ 10 kg: 400 mg/dia (3 dias)',
    eligibilitySummary: 'Contraindicado abaixo de 2 anos',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadro 37 (pág. 89)',
    indications: ['Teníase (Taenia solium / Taenia saginata) — por 3 dias'],
    calculate({ totalMonths, yearsNum, monthsNum, weightKg, hasAgeInput, hasWeightInput }) {
      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return { status: 'incomplete', message: 'Informe o peso da criança para definir a dose.' };
      }
      if (!hasAgeInput) {
        return { status: 'incomplete', message: 'Informe a idade da criança para validar a elegibilidade.' };
      }
      if (totalMonths < 24) {
        return {
          status: 'contraindicated',
          eligible: false,
          badgeText: 'Não indicado',
          alertTitle: 'Contraindicado abaixo de 2 anos de idade',
          alertDetail: `Idade informada: ${formatAgeLabel(yearsNum, monthsNum)}. O Quadro 37 contraindica albendazol em menores de 2 anos.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: formatAgeLabel(yearsNum, monthsNum), ok: false },
            { label: 'Critério mínimo', value: '≥ 2 anos', ok: false },
          ],
          copyText: 'Albendazol (teníase): contraindicado em menores de 2 anos.',
        };
      }

      const under10Kg = weightKg < 10;
      const doseMg = under10Kg ? 200 : 400;
      const doseMl = doseMg / 40;
      const doseCp = under10Kg ? '½ comprimido' : '1 comprimido';

      return {
        status: 'ok',
        eligible: true,
        badgeText: under10Kg ? 'Faixa < 10 kg' : 'Faixa ≥ 10 kg',
        primaryValue: `${formatPtBr(doseMl, 0)} mL / dia`,
        secondaryValue: `${doseMg} mg/dia (${doseCp} de 400 mg) por 3 dias`,
        details: [
          { label: 'Faixa de peso', value: under10Kg ? '< 10 kg' : '≥ 10 kg' },
          { label: 'Dose diária', value: `${doseMg} mg (${formatPtBr(doseMl, 0)} mL ou ${doseCp})` },
          { label: 'Duração', value: '3 dias consecutivos' },
        ],
        clinicalNotes: [
          'A efetividade do albendazol para teníase descrita no Quadro 37 é < 50%; reavaliar evolução clínica.',
        ],
        copyText: `Administrar ${formatPtBr(doseMl, 0)} mL (ou ${doseCp} de 400 mg) de Albendazol por via oral, 1 vez ao dia, por 3 dias.`,
      };
    },
  },
  {
    id: 'albendazol-larva-migrans',
    name: 'Albendazol — Larva Migrans',
    shortName: 'Albendazol (Larva M.)',
    presentation: 'Suspensão 40 mg/mL ou comprimido 400 mg',
    route: 'Via oral',
    category: 'Antiparasitário',
    doseRuleSummary: '10 a 15 mg/kg/dia · máx. 800 mg/dia (3 dias)',
    eligibilitySummary: 'Teto: 20 mL (800 mg/dia) · Indicado > 2 anos',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadro 44 (pág. 101)',
    indications: ['Larva migrans cutânea (bicho geográfico) — por 3 dias'],
    calculate({ totalMonths, yearsNum, monthsNum, weightKg, hasAgeInput, hasWeightInput }) {
      const MAX_MG = 800;
      const MG_PER_ML = 40;

      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return { status: 'incomplete', message: 'Informe o peso da criança para calcular a dose.' };
      }
      if (!hasAgeInput) {
        return { status: 'incomplete', message: 'Informe a idade da criança para validar a elegibilidade.' };
      }
      if (totalMonths <= 24) {
        return {
          status: 'contraindicated',
          eligible: false,
          badgeText: 'Não indicado',
          alertTitle: 'Indicado apenas para crianças > 2 anos',
          alertDetail: `Idade informada: ${formatAgeLabel(yearsNum, monthsNum)}. O Quadro 44 contraindica uso em menores de 2 anos; encaminhar para avaliação médica.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: formatAgeLabel(yearsNum, monthsNum), ok: false },
            { label: 'Critério mínimo', value: '> 2 anos', ok: false },
          ],
          copyText: 'Albendazol (larva migrans): não indicado para crianças ≤ 2 anos.',
        };
      }

      const rawMinMg = weightKg * 10;
      const rawMaxMg = weightKg * 15;
      const minMg = Math.min(rawMinMg, MAX_MG);
      const maxMg = Math.min(rawMaxMg, MAX_MG);
      const capReached = rawMaxMg > MAX_MG;
      const minMl = minMg / MG_PER_ML;
      const maxMl = maxMg / MG_PER_ML;

      const valueLabel =
        minMl === maxMl
          ? `${formatPtBr(maxMl, 2)} mL / dia`
          : `${formatPtBr(minMl, 2)} a ${formatPtBr(maxMl, 2)} mL / dia`;

      const copyDose =
        minMl === maxMl
          ? `${formatPtBr(maxMl, 2)} mL`
          : `${formatPtBr(minMl, 2)} a ${formatPtBr(maxMl, 2)} mL`;

      return {
        status: capReached ? 'warning' : 'ok',
        eligible: true,
        capReached,
        badgeText: capReached ? 'Dose máxima (teto) atingida' : 'Dentro da faixa segura',
        alertTitle: capReached ? 'Dose máxima diária (teto) atingida — 20 mL (800 mg)' : null,
        alertDetail: capReached
          ? 'A faixa calculada atingiu ou ultrapassou o teto de 800 mg/dia (20 mL/dia da suspensão 40 mg/mL).'
          : null,
        primaryValue: valueLabel,
        secondaryValue:
          minMg === maxMg
            ? 'Travado no teto de 800 mg/dia (2 cp ou 20 mL) por 3 dias'
            : `${formatPtBr(minMg, 0)} a ${formatPtBr(maxMg, 0)} mg/dia por 3 dias`,
        details: [
          { label: 'Dose mínima (10 mg/kg/dia)', value: `${formatPtBr(minMg, 0)} mg (${formatPtBr(minMl, 2)} mL)` },
          { label: 'Dose máxima (15 mg/kg/dia)', value: `${formatPtBr(maxMg, 0)} mg (${formatPtBr(maxMl, 2)} mL)` },
          { label: 'Teto diário (Quadro 44)', value: '800 mg/dia (20 mL)', ok: !capReached },
          { label: 'Duração', value: '3 dias' },
        ],
        clinicalNotes: [
          'Associar compressas frias locais para alívio do prurido e orientar não andar descalço em solos arenosos/úmidos.',
        ],
        copyText: `Administrar ${copyDose} de Albendazol suspensão 40 mg/mL por via oral, 1 vez ao dia, por 3 dias.`,
      };
    },
  },

  /* ======================================================================
   * ANALGÉSICOS E ANTITÉRMICOS (Quadros 20–22, 30, 31, 39, 43, 44, 45)
   * ====================================================================== */
  {
    id: 'paracetamol-gotas-200',
    name: 'Paracetamol 200 mg/mL',
    shortName: 'Paracetamol gotas',
    presentation: 'Solução oral em gotas — 200 mg/mL',
    route: 'Via oral',
    category: 'Analgésico / Antitérmico',
    doseRuleSummary: '1 gota/kg/dose · máx. 35 gotas/dose · 6/6h',
    eligibilitySummary: 'Teto: 35 gotas/dose e 75 mg/kg/dia · Evitar em hepatopatia',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadros 20–22, 30, 31, 39, 43–45 (págs. 68–108)',
    indications: [
      'Febre (T. axilar ≥ 38 °C e desconforto)',
      'IVAS, dor de garganta, dor de ouvido, hordéolo, varicela, estomatite e paroníquia',
    ],
    calculate({ weightKg, hasWeightInput }) {
      const MAX_DROPS_PER_DOSE = 35; // Teto absoluto pediátrico (bula/ANVISA)
      const MAX_DAILY_MG_ABSOLUTE = 4000;

      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return { status: 'incomplete', message: 'Informe o peso da criança para calcular as gotas.' };
      }

      const rawDrops = Math.round(weightKg * 1);
      const capReached = rawDrops > MAX_DROPS_PER_DOSE;
      const drops = capReached ? MAX_DROPS_PER_DOSE : rawDrops;
      const maxDailyMg = Math.min(weightKg * 75, MAX_DAILY_MG_ABSOLUTE);

      return {
        status: capReached ? 'warning' : 'ok',
        eligible: true,
        capReached,
        badgeText: capReached ? 'Dose máxima (teto) atingida' : 'Dentro da faixa segura',
        alertTitle: capReached ? 'Dose máxima por tomada atingida — 35 gotas/dose' : null,
        alertDetail: capReached
          ? `O cálculo por peso (${formatDropsLabel(rawDrops)}) ultrapassou o teto absoluto pediátrico e foi travado em 35 gotas/dose. Não exceder 5 administrações em 24 h.`
          : null,
        primaryValue: `${formatDropsLabel(drops)} / dose`,
        secondaryValue: capReached
          ? `Travado no teto de 35 gotas/dose · 6/6h · máx. ${formatPtBr(maxDailyMg, 0)} mg/dia`
          : `A cada 6 horas (se dor ou febre) · até 3 dias · Teto: ${formatPtBr(maxDailyMg, 0)} mg/dia`,
        details: [
          { label: 'Regra do protocolo', value: '1 gota/kg/dose (6/6h)' },
          { label: 'Cálculo bruto por peso', value: formatDropsLabel(rawDrops) },
          { label: 'Teto absoluto por tomada', value: '35 gotas/dose', ok: !capReached },
          { label: 'Teto diário (75 mg/kg/dia)', value: `${formatPtBr(maxDailyMg, 0)} mg/dia (máx. 5 doses/24h)` },
        ],
        clinicalNotes: [
          'Teto pediátrico absoluto: máximo de 35 gotas por dose, independente do peso (não exceder 4.000 mg/dia ou 5 doses/24h).',
          'ATENÇÃO: contraindicado em hepatopatias e história pregressa de problemas hepáticos.',
          'Evitar antitérmicos sem busca do foco infeccioso para não mascarar quadros graves.',
        ],
        copyText: `Administrar ${formatDropsLabel(drops)} de Paracetamol 200 mg/mL por via oral, de 6 em 6 horas se dor ou febre, por até 3 dias.`,
      };
    },
  },
  {
    id: 'dipirona-gotas-500',
    name: 'Dipirona 500 mg/mL',
    shortName: 'Dipirona gotas',
    presentation: 'Solução oral em gotas — 500 mg/mL',
    route: 'Via oral',
    category: 'Analgésico / Antitérmico',
    doseRuleSummary: '1 gota/2 kg/dose · máx. 40 gotas/dose · 6/6h',
    eligibilitySummary: 'Indicado ≥ 3 meses · Teto: 40 gotas/dose (160 gotas/dia)',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadros 20–22, 30, 31, 39, 43 (págs. 68–100)',
    indications: [
      'Febre (T. axilar ≥ 38 °C e desconforto)',
      'IVAS, dor de garganta, dor de ouvido, hordéolo e varicela',
    ],
    calculate({ totalMonths, yearsNum, monthsNum, weightKg, hasAgeInput, hasWeightInput }) {
      const MAX_DROPS_PER_DOSE = 40; // 1.000 mg/dose — teto absoluto (160 gotas/dia = 4 g/dia)

      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return { status: 'incomplete', message: 'Informe o peso da criança para calcular as gotas.' };
      }
      if (!hasAgeInput) {
        return { status: 'incomplete', message: 'Informe a idade para validar o mínimo de 3 meses.' };
      }
      if (totalMonths < 3) {
        return {
          status: 'contraindicated',
          eligible: false,
          badgeText: 'Não indicado',
          alertTitle: 'Não indicado abaixo de 3 meses de idade',
          alertDetail: `Idade informada: ${formatAgeLabel(yearsNum, monthsNum)}. O protocolo indica Dipirona 500 mg/mL apenas para crianças maiores de 3 meses.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: formatAgeLabel(yearsNum, monthsNum), ok: false },
            { label: 'Critério mínimo', value: '≥ 3 meses', ok: false },
          ],
          copyText: 'Dipirona 500 mg/mL (gotas): não indicada para menores de 3 meses.',
        };
      }

      const rawDrops = weightKg / 2;
      const roundedRaw = Math.max(1, Math.round(rawDrops));
      const capReached = roundedRaw > MAX_DROPS_PER_DOSE;
      const drops = capReached ? MAX_DROPS_PER_DOSE : roundedRaw;
      const doseMgApprox = drops * 25;

      return {
        status: capReached ? 'warning' : 'ok',
        eligible: true,
        capReached,
        badgeText: capReached ? 'Dose máxima (teto) atingida' : 'Indicado · 6/6h',
        alertTitle: capReached ? 'Dose máxima por tomada atingida — 40 gotas/dose (1.000 mg)' : null,
        alertDetail: capReached
          ? `O cálculo por peso (${formatDropsLabel(roundedRaw)}) ultrapassou o teto absoluto e foi travado em 40 gotas/dose (máx. 160 gotas/dia).`
          : null,
        primaryValue: `${formatDropsLabel(drops)} / dose`,
        secondaryValue: capReached
          ? 'Travado no teto máximo de 40 gotas/dose (~1.000 mg)'
          : `A cada 6 horas (se dor ou febre) · até 3 dias (~${formatPtBr(doseMgApprox, 0)} mg/dose)`,
        details: [
          { label: 'Regra do protocolo', value: '1 gota / 2 kg / dose (6/6h)' },
          { label: 'Cálculo bruto por peso', value: `${formatPtBr(weightKg, 2)} ÷ 2 = ${formatPtBr(rawDrops, 1)} gotas` },
          { label: 'Teto absoluto por tomada', value: '40 gotas/dose (160 gotas/dia)', ok: !capReached },
          { label: 'Duração máxima', value: 'Até 3 dias (reavaliar em 24–48 h)' },
        ],
        clinicalNotes: [
          'Teto absoluto por tomada: máximo de 40 gotas/dose (1.000 mg) e 160 gotas/dia (4.000 mg), independente do peso.',
          'ATENÇÃO: contraindicada em risco de doenças hematológicas e história pregressa de problemas sanguíneos.',
        ],
        copyText: `Administrar ${formatDropsLabel(drops)} de Dipirona 500 mg/mL por via oral, de 6 em 6 horas se dor ou febre, por até 3 dias.`,
      };
    },
  },
  {
    id: 'ibuprofeno-gotas-50',
    name: 'Ibuprofeno 50 mg/mL',
    shortName: 'Ibuprofeno gotas',
    presentation: 'Suspensão oral em gotas — 50 mg/mL',
    route: 'Via oral',
    category: 'Analgésico / Antitérmico',
    doseRuleSummary: '1 gota/kg/dose · máx. 40 gotas/dose · 6/6h ou 8/8h',
    eligibilitySummary: 'Indicado ≥ 6 meses · Teto: 40 gotas/dose · PROIBIDO se dengue',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadros 21, 22, 30, 31, 44 (págs. 69–101)',
    indications: [
      'Febre / dor de garganta / resfriado (6/6h, até 3 dias)',
      'Dor de ouvido / paroníquia aguda (8/8h, até 3 dias)',
    ],
    calculate({ totalMonths, yearsNum, monthsNum, weightKg, hasAgeInput, hasWeightInput }) {
      const MAX_DROPS_PER_DOSE = 40; // Teto absoluto obrigatório independente do peso!

      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return { status: 'incomplete', message: 'Informe o peso da criança para calcular as gotas.' };
      }
      if (!hasAgeInput) {
        return { status: 'incomplete', message: 'Informe a idade para validar o mínimo de 6 meses.' };
      }
      if (totalMonths < 6) {
        return {
          status: 'contraindicated',
          eligible: false,
          badgeText: 'Não indicado',
          alertTitle: 'Contraindicado em menores de 6 meses',
          alertDetail: `Idade informada: ${formatAgeLabel(yearsNum, monthsNum)}. O protocolo proíbe o uso de ibuprofeno em menores de 6 meses.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: formatAgeLabel(yearsNum, monthsNum), ok: false },
            { label: 'Critério mínimo', value: '≥ 6 meses', ok: false },
          ],
          copyText: 'Ibuprofeno 50 mg/mL (gotas): contraindicado em menores de 6 meses.',
        };
      }

      const rawDrops = Math.round(weightKg * 1);
      const capReached = rawDrops > MAX_DROPS_PER_DOSE;
      const drops = capReached ? MAX_DROPS_PER_DOSE : rawDrops;
      const maxDailyMg = weightKg * 40;

      return {
        status: capReached ? 'warning' : 'ok',
        eligible: true,
        capReached,
        badgeText: capReached ? 'Dose máxima (teto) atingida' : 'Indicado · Ver alerta dengue',
        alertTitle: capReached ? 'Dose máxima por tomada atingida — 40 gotas/dose' : null,
        alertDetail: capReached
          ? `Independentemente do peso (${formatPtBr(weightKg, 2)} kg → ${formatDropsLabel(rawDrops)}), não se deve administrar mais de 40 gotas de ibuprofeno 50 mg/mL por dose.`
          : null,
        extraWarning:
          'NÃO UTILIZAR EM SUSPEITA DE DENGUE OU ARBOVIROSE. Confirmar sempre antes de prescrever.',
        primaryValue: `${formatDropsLabel(drops)} / dose`,
        secondaryValue: capReached
          ? 'Travado no teto máximo absoluto de 40 gotas/dose · 6/6h ou 8/8h'
          : `6/6h (febre/resfriado) ou 8/8h (otite/paroníquia) · Teto: ${formatPtBr(maxDailyMg, 0)} mg/dia`,
        details: [
          { label: 'Regra do protocolo', value: '1 gota/kg/dose' },
          { label: 'Cálculo bruto por peso', value: formatDropsLabel(rawDrops) },
          { label: 'Teto absoluto por tomada', value: '40 gotas/dose', ok: !capReached },
          { label: 'Teto diário (40 mg/kg/dia)', value: `${formatPtBr(maxDailyMg, 0)} mg/dia` },
        ],
        clinicalNotes: [
          'Teto absoluto obrigatório: NUNCA ultrapassar 40 gotas por dose, independentemente do peso da criança.',
          'Proibido em menores de 6 meses e em casos de suspeita de dengue ou arboviroses.',
        ],
        copyText: `Administrar ${formatDropsLabel(drops)} de Ibuprofeno 50 mg/mL por via oral, de 6 em 6 horas (ou de 8 em 8 horas, conforme indicação), por até 3 dias.`,
      };
    },
  },

  /* ======================================================================
   * HIDRATAÇÃO ORAL / DIARREIA (Quadros 33 e 34, págs. 86–87)
   * ====================================================================== */
  {
    id: 'sro-plano-a',
    name: 'SRO — Plano A (Diarreia)',
    shortName: 'SRO Plano A',
    presentation: 'Sais de Reidratação Oral (após cada evacuação)',
    route: 'Via oral',
    category: 'Hidratação Oral',
    doseRuleSummary: 'Volume por faixa etária após evacuação diarreica',
    eligibilitySummary: 'Domiciliar · Prevenção da desidratação',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadro 33 (pág. 86)',
    indications: ['Diarreia aguda sem desidratação (Plano A)'],
    calculate({ totalMonths, hasAgeInput }) {
      if (!hasAgeInput) {
        return { status: 'incomplete', message: 'Informe a idade da criança para definir o volume do Plano A.' };
      }

      let rangeLabel = '';
      let band = '';
      let copyText = '';
      if (totalMonths < 12) {
        rangeLabel = '50 a 100 mL';
        band = 'Menores de 1 ano';
        copyText = 'Ofertar 50 a 100 mL (0,05 a 0,1 litro) de SRO após cada evacuação diarreica.';
      } else if (totalMonths <= 120) {
        rangeLabel = '100 a 200 mL';
        band = 'De 1 a 10 anos';
        copyText = 'Ofertar 100 a 200 mL (0,1 a 0,2 litro) de SRO após cada evacuação diarreica.';
      } else {
        rangeLabel = 'À vontade (o que aceitar)';
        band = 'Maiores de 10 anos';
        copyText = 'Ofertar SRO conforme a aceitação após cada evacuação diarreica.';
      }

      return {
        status: 'ok',
        eligible: true,
        badgeText: band,
        primaryValue: rangeLabel,
        secondaryValue: 'Administrar após cada evacuação diarreica',
        details: [
          { label: 'Faixa etária', value: band },
          { label: 'Volume por evacuação', value: rangeLabel },
          { label: 'Alimentação habitual', value: 'Manter (em AME: só leite materno + SRO)' },
        ],
        clinicalNotes: [
          'Orientar retorno imediato se não melhorar em 2 dias ou apresentar sinais de alerta (sangue nas fezes, vômitos repetidos, muita sede, recusa alimentar, redução de diurese).',
        ],
        copyText,
      };
    },
  },
  {
    id: 'sro-plano-b',
    name: 'SRO — Plano B (Desidratação)',
    shortName: 'SRO Plano B',
    presentation: 'Sais de Reidratação Oral (na unidade de saúde)',
    route: 'Via oral',
    category: 'Hidratação Oral',
    doseRuleSummary: '50 a 100 mL/kg (média 75 mL/kg) em 4–6 h · teto 4 L',
    eligibilitySummary: 'Realizado no estabelecimento de saúde',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadro 34 (pág. 87)',
    indications: ['Diarreia com desidratação leve a moderada (Plano B)'],
    calculate({ weightKg, hasWeightInput }) {
      const MAX_VOLUME_ML = 4000; // 4 litros teto prático em 4–6h sem reavaliação médica

      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return { status: 'incomplete', message: 'Informe o peso da criança para calcular o volume de reidratação.' };
      }

      const rawMinMl = weightKg * 50;
      const rawAvgMl = weightKg * 75;
      const rawMaxMl = weightKg * 100;
      const capReached = rawMaxMl > MAX_VOLUME_ML;
      const minMl = Math.min(rawMinMl, MAX_VOLUME_ML);
      const avgMl = Math.min(rawAvgMl, MAX_VOLUME_ML);
      const maxMl = Math.min(rawMaxMl, MAX_VOLUME_ML);

      const rangeText =
        minMl === maxMl
          ? formatLiters(maxMl)
          : `${formatPtBr(minMl / 1000, 2)} a ${formatPtBr(maxMl / 1000, 2)} litros`;

      return {
        status: capReached ? 'warning' : 'ok',
        eligible: true,
        capReached,
        badgeText: capReached ? 'Teto prático (4 L) atingido' : 'Em 4 a 6 horas (UBS)',
        alertTitle: capReached ? 'Teto prático de segurança atingido — 4 litros em 4 a 6 h' : null,
        alertDetail: capReached
          ? 'Volumes superiores a 4 litros em 4 a 6 horas devem ser individualizados sob avaliação médica contínua.'
          : null,
        primaryValue:
          minMl === maxMl
            ? `${formatPtBr(maxMl, 0)} mL`
            : `${formatPtBr(minMl, 0)} a ${formatPtBr(maxMl, 0)} mL`,
        secondaryValue: `Média recomendada: ${formatPtBr(avgMl, 0)} mL (${formatLiters(avgMl)}) em 4 a 6 horas`,
        details: [
          { label: 'Volume mínimo (50 mL/kg)', value: `${formatPtBr(minMl, 0)} mL` },
          { label: 'Volume médio (75 mL/kg)', value: `${formatPtBr(avgMl, 0)} mL` },
          { label: 'Volume máximo (100 mL/kg)', value: `${formatPtBr(maxMl, 0)} mL`, ok: !capReached },
          { label: 'Tempo de administração', value: '4 a 6 horas' },
        ],
        clinicalNotes: [
          'A quantidade ingerida dependerá da sede do paciente; reavaliar frequentemente na unidade de saúde.',
          'Se não houver melhora após 6 horas, encaminhar ao hospital de referência para internação.',
          'Em suspeita de dengue, seguir fluxograma específico do Ministério da Saúde.',
        ],
        copyText: `Ofertar ${rangeText} (média de ${formatLiters(avgMl)}) de SRO continuamente, conforme a aceitação, no período de 4 a 6 horas.`,
      };
    },
  },

  /* ======================================================================
   * SUPLEMENTAÇÃO NUTRICIONAL (Quadro 16, pág. 55)
   * ====================================================================== */
  {
    id: 'ferro-profilaxia',
    name: 'Ferro Elementar (Profilaxia)',
    shortName: 'Ferro profilático',
    presentation: 'Suplementação oral (1 mg/kg/dia padrão)',
    route: 'Via oral',
    category: 'Suplementação',
    doseRuleSummary: '1 mg/kg/dia · teto profilático 15 mg/dia',
    eligibilitySummary: 'Conforme fatores de risco (6–24 meses)',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadro 16 (pág. 55)',
    indications: [
      'RN a termo AIG em AME sem fator de risco (ciclos entre 6 e 24 meses)',
      'RN a termo AIG com fator de risco (3º ao 24º mês)',
      'RN BPN / prematuro (doses ajustadas no 1º ano)',
    ],
    calculate({ weightKg, hasWeightInput }) {
      const MAX_PROPHYLAXIS_MG = 15; // Teto diário seguro para profilaxia infantil

      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return { status: 'incomplete', message: 'Informe o peso da criança para calcular a dose diária.' };
      }

      const rawMg1 = weightKg * 1;
      const capReached = rawMg1 > MAX_PROPHYLAXIS_MG;
      const mg1 = capReached ? MAX_PROPHYLAXIS_MG : rawMg1;
      const mg2 = Math.min(weightKg * 2, MAX_PROPHYLAXIS_MG);
      const mg3 = Math.min(weightKg * 3, MAX_PROPHYLAXIS_MG);
      const mg4 = Math.min(weightKg * 4, MAX_PROPHYLAXIS_MG);

      return {
        status: capReached ? 'warning' : 'ok',
        eligible: true,
        capReached,
        badgeText: capReached ? 'Dose máxima (teto) atingida' : 'Profilaxia diária',
        alertTitle: capReached ? 'Teto profilático atingido — 15 mg/dia de ferro elementar' : null,
        alertDetail: capReached
          ? `A dose profilática calculada (${formatPtBr(rawMg1, 1)} mg/dia) ultrapassou o limite diário usual e foi travada em 15 mg/dia. Para anemia confirmada, seguir avaliação médica.`
          : null,
        primaryValue: `${formatPtBr(mg1, 1)} mg / dia`,
        secondaryValue: 'Ferro elementar na dose padrão (1 mg/kg/dia)',
        details: [
          { label: 'Padrão / 2º ano (1 mg/kg/dia)', value: `${formatPtBr(mg1, 1)} mg/dia`, ok: !capReached },
          { label: 'BPN < 2.500 g ou PT 1.500–2.500 g (2 mg/kg)', value: `${formatPtBr(mg2, 1)} mg/dia` },
          { label: 'Prematuro 1.000–1.500 g (3 mg/kg)', value: `${formatPtBr(mg3, 1)} mg/dia` },
          { label: 'Prematuro < 1.000 g (4 mg/kg)', value: `${formatPtBr(mg4, 1)} mg/dia` },
        ],
        clinicalNotes: [
          'RN a termo AIG em AME sem fator de risco: 2 ciclos de 3 meses entre 6 e 24 meses (intervalo de 3 meses).',
          'Evitar ingestão simultânea com leite ou chás (reduzem absorção); preferir associar a fontes de vitamina C.',
          'Converter mg de ferro elementar para gotas/mL conforme a concentração exata do frasco disponível na UBS.',
        ],
        copyText: `Administrar ${formatPtBr(mg1, 1)} mg de ferro elementar (em gotas ou mL conforme concentração do frasco) por via oral, 1 vez ao dia.`,
      };
    },
  },

  /* ======================================================================
   * TÓPICOS E CAVIDADE ORAL (Quadros 42, 43 e 45 — págs. 99, 100 e 108)
   * ====================================================================== */
  {
    id: 'nistatina-oral',
    name: 'Nistatina 100.000 UI/mL',
    shortName: 'Nistatina oral',
    presentation: 'Suspensão oral — 100.000 UI/mL',
    route: 'Via oral / tópica oral',
    category: 'Tópico / Boca e Pele',
    doseRuleSummary: '1 mL a cada 6 horas (dose fixa)',
    eligibilitySummary: 'Até 48 h após melhora (máx. 14 dias)',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadro 45 (pág. 108)',
    indications: ['Candidíase oral ("sapinho")'],
    calculate() {
      return {
        status: 'ok',
        eligible: true,
        badgeText: 'Dose fixa · 6/6h',
        primaryValue: '1 mL / dose',
        secondaryValue: '100.000 UI a cada 6 horas na cavidade oral',
        details: [
          { label: 'Volume por aplicação', value: '1 mL (100.000 UI)' },
          { label: 'Frequência', value: 'A cada 6 horas (4×/dia)' },
          { label: 'Duração', value: 'Até 48 h após melhora (máx. 14 dias)' },
        ],
        clinicalNotes: [
          'Manter higienização/escovação oral normal; ferver chupetas e mamadeiras por 20 min ao menos 1×/dia.',
          'Orientar mães em aleitamento quanto aos cuidados com as mamas (enxaguar, secar ao ar livre).',
        ],
        copyText: 'Administrar 1 mL de Nistatina 100.000 UI/mL por via oral (cavidade oral), de 6 em 6 horas, até 48 horas após desaparecimento dos sintomas (máximo 14 dias).',
      };
    },
  },
  {
    id: 'permetrina-1-pediculose',
    name: 'Permetrina 1% (Loção)',
    shortName: 'Permetrina 1%',
    presentation: 'Loção tópica 1% — Pediculose',
    route: 'Uso tópico (couro cabeludo)',
    category: 'Tópico / Boca e Pele',
    doseRuleSummary: 'Agir por 10 min · repetir em 9 dias',
    eligibilitySummary: 'Seguro ≥ 2 meses · Não recomendado < 2 meses',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadro 42 (pág. 99)',
    indications: ['Pediculose (piolhos e lêndeas)'],
    calculate({ totalMonths, yearsNum, monthsNum, hasAgeInput }) {
      if (hasAgeInput && totalMonths < 2) {
        return {
          status: 'contraindicated',
          eligible: false,
          badgeText: 'Não indicado',
          alertTitle: 'Não recomendado abaixo de 2 meses de idade',
          alertDetail: `Idade informada: ${formatAgeLabel(yearsNum, monthsNum)}. Segundo o Quadro 42, o uso da permetrina é seguro a partir de 2 meses de vida.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: formatAgeLabel(yearsNum, monthsNum), ok: false },
            { label: 'Critério mínimo', value: '≥ 2 meses', ok: false },
          ],
          copyText: 'Permetrina 1% loção: não recomendada em menores de 2 meses.',
        };
      }

      return {
        status: 'ok',
        eligible: true,
        badgeText: 'Uso tópico · ≥ 2 meses',
        primaryValue: '10 minutos',
        secondaryValue: 'Aplicar no couro cabeludo, nuca e atrás das orelhas e enxaguar',
        details: [
          { label: 'Local', value: 'Couro cabeludo, nuca e retroauricular' },
          { label: 'Tempo de ação', value: '10 minutos (enxaguar com água morna)' },
          { label: 'Reaplicação', value: 'Repetir 1 vez em 9 dias' },
        ],
        clinicalNotes: [
          'Remover parasitas e lêndeas com pente fino nos cabelos úmidos a cada 2 a 3 dias.',
          'Não lavar o cabelo pelas próximas 24 a 48 h após a aplicação.',
        ],
        copyText: 'Aplicar Permetrina 1% loção no couro cabeludo, nuca e atrás das orelhas, deixar agir por 10 minutos e enxaguar com água morna. Remover lêndeas com pente fino e repetir em 9 dias.',
      };
    },
  },
  {
    id: 'permetrina-5-escabiose',
    name: 'Permetrina 5% (Loção)',
    shortName: 'Permetrina 5%',
    presentation: 'Loção tópica 5% — Escabiose',
    route: 'Uso tópico corporal',
    category: 'Tópico / Boca e Pele',
    doseRuleSummary: 'Agir por 8 a 14 h · enxaguar no banho',
    eligibilitySummary: 'Seguro ≥ 2 meses · Não recomendado < 2 meses',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadro 42 (pág. 99)',
    indications: ['Escabiose (sarna)'],
    calculate({ totalMonths, yearsNum, monthsNum, hasAgeInput }) {
      if (hasAgeInput && totalMonths < 2) {
        return {
          status: 'contraindicated',
          eligible: false,
          badgeText: 'Não indicado',
          alertTitle: 'Não recomendado abaixo de 2 meses de idade',
          alertDetail: `Idade informada: ${formatAgeLabel(yearsNum, monthsNum)}. Segundo o Quadro 42, o uso da permetrina é seguro a partir de 2 meses de vida.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: formatAgeLabel(yearsNum, monthsNum), ok: false },
            { label: 'Critério mínimo', value: '≥ 2 meses', ok: false },
          ],
          copyText: 'Permetrina 5% loção: não recomendada em menores de 2 meses.',
        };
      }

      const under2Years = hasAgeInput && totalMonths < 24;

      return {
        status: 'ok',
        eligible: true,
        badgeText: under2Years ? 'Incluir face/couro (< 2 anos)' : 'Uso tópico · ≥ 2 meses',
        extraWarning: under2Years
          ? 'Criança < 2 anos: incluir couro cabeludo, face (evitar área periocular e perilabial), pescoço e orelhas na aplicação.'
          : null,
        primaryValue: '8 a 14 horas',
        secondaryValue: 'Aplicar no corpo inteiro (pescoço para baixo) e enxaguar no banho',
        details: [
          { label: 'Local', value: under2Years ? 'Corpo inteiro + couro cabeludo/face*' : 'Corpo inteiro (pescoço para baixo)' },
          { label: 'Tempo de ação', value: '8 a 14 horas' },
          { label: 'Reaplicação', value: 'Pode repetir em 1 a 2 semanas' },
        ],
        clinicalNotes: [
          'Afastar a criança das atividades habituais até 24 horas após o início do tratamento.',
          'Orientar lavagem de roupas pessoais e de cama; tratar contactantes conforme protocolo local.',
        ],
        copyText: under2Years
          ? 'Aplicar Permetrina 5% loção por todo o corpo, incluindo couro cabeludo, face (evitar olhos e boca), pescoço e orelhas, deixar agir por 8 a 14 horas e enxaguar no banho. Repetir em 1 a 2 semanas se necessário.'
          : 'Aplicar Permetrina 5% loção por todo o corpo (pescoço para baixo), deixar agir por 8 a 14 horas e enxaguar no banho. Repetir em 1 a 2 semanas se necessário.',
      };
    },
  },
  {
    id: 'miconazol-topico',
    name: 'Miconazol 2% (Tópico)',
    shortName: 'Miconazol 2%',
    presentation: 'Creme/apresentação tópica 2%',
    route: 'Uso tópico (área de fraldas)',
    category: 'Tópico / Boca e Pele',
    doseRuleSummary: 'Aplicar de 8/8h até resolução do quadro',
    eligibilitySummary: 'Dermatite / candidíase de fraldas',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadro 42 (pág. 99)',
    indications: ['Candidíase de fraldas', 'Dermatite de fraldas associada a fungo'],
    calculate() {
      return {
        status: 'ok',
        eligible: true,
        badgeText: 'Uso tópico · 8/8h',
        primaryValue: '3× ao dia (8/8h)',
        secondaryValue: 'Aplicar camada fina na região de fraldas até resolução',
        details: [
          { label: 'Concentração', value: 'Miconazol 2% tópico' },
          { label: 'Frequência', value: 'A cada 8 horas' },
          { label: 'Duração', value: 'Até resolução completa do quadro' },
        ],
        clinicalNotes: [
          'Manter a área seca e limpa com trocas frequentes de fralda e creme de barreira (óxido de zinco).',
          'Evitar pós (amido/talco) pelo risco respiratório. Se dermatite grave, encaminhar para avaliação médica.',
        ],
        copyText: 'Aplicar Miconazol 2% tópico na região de fraldas, de 8 em 8 horas, até resolução do quadro.',
      };
    },
  },
  {
    id: 'pasta-dagua-varicela',
    name: "Pasta d'água (Óxido de zinco)",
    shortName: "Pasta d'água",
    presentation: 'Pasta tópica à base de óxido de zinco',
    route: 'Uso tópico',
    category: 'Tópico / Boca e Pele',
    doseRuleSummary: 'Aplicar 2×/dia até resolução dos sintomas',
    eligibilitySummary: 'Alívio sintomático em varicela',
    reference: 'Protocolo PREFPOA Nº 6/2024 · Quadro 43 (pág. 100)',
    indications: ['Varicela (catapora) — uso tópico sintomático'],
    calculate() {
      return {
        status: 'ok',
        eligible: true,
        badgeText: 'Uso tópico · 2×/dia',
        primaryValue: '2× ao dia',
        secondaryValue: 'Aplicar nas lesões até resolução dos sintomas',
        details: [
          { label: 'Frequência', value: '2 vezes ao dia' },
          { label: 'Duração', value: 'Até resolução dos sintomas' },
        ],
        clinicalNotes: [
          'Orientar banho morno/frio com sabão neutro, corte de unhas (prevenir infecção secundária) e afastamento escolar por 7 dias.',
          'Considerar antitérmico (Paracetamol ou Dipirona se > 3 meses). Notificar surtos.',
        ],
        copyText: "Aplicar Pasta d'água (óxido de zinco) nas lesões de varicela, 2 vezes ao dia, até resolução dos sintomas.",
      };
    },
  },
];
