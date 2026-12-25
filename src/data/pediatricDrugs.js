/**
 * Regras de cálculo pediátrico isoladas — Calculadora Pediátrica de Doses (APS)
 *
 * Referência clínica base:
 * Protocolo de Enfermagem na Atenção Básica/Primária — Saúde da Criança e do Adolescente
 * COREN/RS (Quadro 37, pág. 89 — Tratamento conforme a parasitose intestinal).
 */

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

export function formatAgeSummary(years, months) {
  const y = Number.isFinite(years) ? Math.max(0, Math.floor(years)) : 0;
  const m = Number.isFinite(months) ? Math.max(0, Math.floor(months)) : 0;
  const totalMonths = y * 12 + m;

  if (totalMonths === 0 && y === 0 && m === 0) return '0 meses';

  const parts = [];
  if (y > 0) parts.push(`${y} ${y === 1 ? 'ano' : 'anos'}`);
  if (m > 0) parts.push(`${m} ${m === 1 ? 'mês' : 'meses'}`);
  return `${parts.join(' e ')} (${totalMonths} ${totalMonths === 1 ? 'mês' : 'meses'})`;
}

export function parsePtBrNumber(raw) {
  if (raw === '' || raw === null || raw === undefined) return NaN;
  const normalized = String(raw).trim().replace(',', '.');
  if (!/^\d*\.?\d*$/.test(normalized) || normalized === '.') return NaN;
  return Number(normalized);
}

export const PEDIATRIC_DRUGS = [
  {
    id: 'ivermectina-6mg',
    name: 'Ivermectina 6 mg',
    shortName: 'Ivermectina',
    presentation: 'Comprimidos de 6 mg (6.000 mcg)',
    route: 'Via oral',
    category: 'Antiparasitário',
    doseRuleSummary: '200 mcg/kg · dose única · arredondado em 0,5 cp',
    eligibilitySummary: 'Idade ≥ 5 anos (60 meses) e peso ≥ 15 kg',
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 37 (pág. 89)',
    indications: [
      'Ascaridíase (dose única)',
      'Tricuríase (dose única)',
      'Estrongiloidíase (dose única ou por 2 dias)',
    ],
    calculate({ totalMonths, weightKg, hasAgeInput, hasWeightInput }) {
      const MIN_AGE_MONTHS = 60;
      const MIN_WEIGHT_KG = 15;
      const MCG_PER_KG = 200;
      const MCG_PER_TABLET = 6000;

      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return {
          status: 'incomplete',
          message: 'Informe o peso da criança para calcular a dose.',
        };
      }

      if (!hasAgeInput) {
        return {
          status: 'incomplete',
          message: 'Informe a idade (anos e/ou meses) para validar a elegibilidade.',
        };
      }

      const meetsAge = totalMonths >= MIN_AGE_MONTHS;
      const meetsWeight = weightKg >= MIN_WEIGHT_KG;

      if (!meetsAge || !meetsWeight) {
        const failedReasons = [];
        if (!meetsAge) {
          failedReasons.push(`idade atual de ${totalMonths} meses (mínimo: 60 meses / 5 anos)`);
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
          primaryUnit: '',
          secondaryValue: 'Não administrar com os critérios atuais',
          details: [
            { label: 'Idade informada', value: `${totalMonths} meses`, ok: meetsAge },
            { label: 'Peso informado', value: `${formatPtBr(weightKg, 2)} kg`, ok: meetsWeight },
            { label: 'Critério de idade', value: '≥ 5 anos (60 meses)', ok: meetsAge },
            { label: 'Critério de peso', value: '≥ 15 kg', ok: meetsWeight },
          ],
          recordLines: [
            'Resultado: NÃO INDICADO (exige idade ≥ 5 anos e peso ≥ 15 kg).',
            `Motivo: ${failedReasons.join('; ')}.`,
          ],
        };
      }

      const rawDoseMcg = weightKg * MCG_PER_KG;
      const rawTablets = weightKg / 30;
      const roundedTablets = Math.round(rawTablets * 2) / 2;
      const finalDoseMcg = roundedTablets * MCG_PER_TABLET;
      const finalDoseMg = finalDoseMcg / 1000;
      const tabletsLabel = formatTabletsLabel(roundedTablets);
      const effectiveMcgPerKg = finalDoseMcg / weightKg;

      return {
        status: 'ok',
        eligible: true,
        capReached: false,
        badgeText: 'Indicado · Dose calculada',
        primaryValue: tabletsLabel,
        primaryUnit: 'Ivermectina 6 mg',
        secondaryValue: `Dose teórica: ${formatPtBr(rawDoseMcg, 0)} mcg (${formatPtBr(rawTablets, 2)} cp) → ajustada para ${formatPtBr(finalDoseMcg, 0)} mcg (${formatPtBr(finalDoseMg, 1)} mg)`,
        details: [
          { label: 'Dose teórica (200 mcg/kg)', value: `${formatPtBr(rawDoseMcg, 0)} mcg` },
          { label: 'Fórmula em comprimidos', value: `${formatPtBr(weightKg, 2)} ÷ 30 = ${formatPtBr(rawTablets, 2)} cp` },
          { label: 'Arredondamento (múltiplo de 0,5)', value: tabletsLabel },
          { label: 'Dose final administrada', value: `${formatPtBr(finalDoseMcg, 0)} mcg (${formatPtBr(effectiveMcgPerKg, 0)} mcg/kg)` },
        ],
        clinicalNotes: [
          'Administrar somente comprimidos inteiros ou metades (6 mg = 6.000 mcg; ½ cp = 3.000 mcg).',
          'Atenção à posologia conforme parasitose: dose única (ascaridíase/tricuríase) ou por 2 dias (estrongiloidíase).',
          'Confirmar ausência de contraindicações clínicas e seguir prescrição/protocolo local vigente.',
        ],
        recordLines: [
          `Cálculo teórico: 200 mcg/kg × ${formatPtBr(weightKg, 2)} kg = ${formatPtBr(rawDoseMcg, 0)} mcg (${formatPtBr(rawTablets, 2)} cp).`,
          `Dose final arredondada (0,5 cp): ${tabletsLabel} de Ivermectina 6 mg (${formatPtBr(finalDoseMcg, 0)} mcg / ${formatPtBr(finalDoseMg, 1)} mg).`,
          'Critérios atendidos: idade ≥ 5 anos e peso ≥ 15 kg.',
        ],
      };
    },
  },
  {
    id: 'solucao-oral-15-40',
    name: 'Solução Oral (15 mg / 40 mL)',
    shortName: 'Solução Oral',
    presentation: 'Suspensão oral 40 mg/mL (cálculo: 15 mg/kg)',
    route: 'Via oral',
    category: 'Suspensão pediátrica',
    doseRuleSummary: 'Peso × 0,375 mL (15 mg/kg ÷ 40 mg/mL)',
    eligibilitySummary: 'Teto de segurança: 6,25 mL (250 mg)',
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 37 (pág. 89)',
    indications: [
      'Cálculo padrão de volume em mL por peso',
      'Referência de concentração 40 mg/mL (ex.: metronidazol 15 mg/kg/dia, máx. 250 mg)',
    ],
    calculate({ totalMonths, weightKg, hasAgeInput, hasWeightInput }) {
      const FACTOR_ML_PER_KG = 0.375; // 15 / 40
      const MAX_VOLUME_ML = 6.25;
      const MAX_DOSE_MG = 250;
      const MG_PER_ML = 40;

      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return {
          status: 'incomplete',
          message: 'Informe o peso da criança para calcular o volume em mL.',
        };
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
        alertTitle: capReached ? 'Dose máxima (teto) atingida' : null,
        alertDetail: capReached
          ? `O volume calculado (${formatPtBr(rawVolumeMl, 2)} mL / ${formatPtBr(rawDoseMg, 1)} mg) ultrapassou o limite de segurança e foi travado em 6,25 mL (250 mg).`
          : null,
        extraWarning: underOneYearWarning
          ? 'Atenção à idade (< 1 ano): no protocolo de referência (Quadro 37, pág. 89), metronidazol suspensão 40 mg/mL é contraindicado abaixo de 1 ano. Verifique o fármaco e a conduta médica.'
          : null,
        primaryValue: `${formatPtBr(finalVolumeMl, 2)} mL`,
        primaryUnit: 'Solução Oral (15 mg / 40 mL)',
        secondaryValue: capReached
          ? `Equivalente ao teto de 250 mg (valor bruto antes do teto: ${formatPtBr(rawVolumeMl, 2)} mL)`
          : `Equivalente a ${formatPtBr(finalDoseMg, 1)} mg (fórmula: ${formatPtBr(weightKg, 2)} × 0,375 mL)`,
        details: [
          { label: 'Fórmula aplicada', value: `${formatPtBr(weightKg, 2)} kg × 15 ÷ 40` },
          { label: 'Volume calculado (bruto)', value: `${formatPtBr(rawVolumeMl, 2)} mL` },
          { label: 'Teto de segurança', value: '6,25 mL (250 mg)', ok: !capReached },
          { label: 'Dose final recomendada', value: `${formatPtBr(finalVolumeMl, 2)} mL (${formatPtBr(finalDoseMg, 1)} mg)` },
        ],
        clinicalNotes: [
          'Usar seringa dosadora graduada em mL para maior precisão na administração pediátrica.',
          'Atenção ao fracionamento conforme indicação clínica (no Quadro 37 do protocolo COREN/RS, o metronidazol 15 mg/kg/dia para giardíase é fracionado em 3×/dia, máx. 250 mg/dose).',
          'Confirmar concentração exata do frasco disponível na unidade antes de orientar a família.',
        ],
        recordLines: [
          `Cálculo bruto: ${formatPtBr(weightKg, 2)} kg × 0,375 = ${formatPtBr(rawVolumeMl, 2)} mL (${formatPtBr(rawDoseMg, 1)} mg).`,
          capReached
            ? `TETO ATINGIDO: volume travado em 6,25 mL (250 mg).`
            : `Volume final: ${formatPtBr(finalVolumeMl, 2)} mL (${formatPtBr(finalDoseMg, 1)} mg).`,
          ...(underOneYearWarning
            ? ['Alerta clínico: criança < 1 ano — verificar contraindicação etária conforme protocolo.']
            : []),
        ],
      };
    },
  },
];

/*
 * ============================================================================
 * MODELO PARA EXPANSÃO RÁPIDA DE NOVOS FÁRMACOS PEDIÁTRICOS (mg/kg/dose + teto)
 * ============================================================================
 * Copie o objeto abaixo para dentro do array PEDIATRIC_DRUGS e ajuste os valores:
 *
 * {
 *   id: 'exemplo-amoxicilina-50mg',
 *   name: 'Amoxicilina 250 mg/5 mL',
 *   shortName: 'Amoxicilina',
 *   presentation: 'Suspensão oral 50 mg/mL (250 mg / 5 mL)',
 *   route: 'Via oral',
 *   category: 'Antibiótico',
 *   doseRuleSummary: '50 mg/kg/dia · dividir em 2 ou 3 doses',
 *   eligibilitySummary: 'Teto diário: 1.500 mg/dia (ou conforme protocolo)',
 *   reference: 'Protocolo APS / Ministério da Saúde',
 *   indications: ['Ex.: Otite média aguda', 'Faringoamigdalite'],
 *   calculate({ totalMonths, weightKg, hasAgeInput, hasWeightInput }) {
 *     const MG_KG_DIA = 50;          // mg/kg/dia (ou mg/kg/dose)
 *     const CONCENTRATION_MG_ML = 50; // 250 mg / 5 mL = 50 mg/mL
 *     const DOSES_PER_DAY = 3;       // ex.: de 8/8h
 *     const MAX_DAILY_MG = 1500;     // teto diário em mg
 *
 *     if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
 *       return { status: 'incomplete', message: 'Informe o peso da criança para calcular a dose.' };
 *     }
 *
 *     const rawDailyMg = weightKg * MG_KG_DIA;
 *     const capReached = rawDailyMg > MAX_DAILY_MG;
 *     const finalDailyMg = capReached ? MAX_DAILY_MG : rawDailyMg;
 *     const doseMg = finalDailyMg / DOSES_PER_DAY;
 *     const doseMl = doseMg / CONCENTRATION_MG_ML;
 *
 *     return {
 *       status: capReached ? 'warning' : 'ok',
 *       eligible: true,
 *       capReached,
 *       badgeText: capReached ? 'Dose máxima (teto) atingida' : 'Dentro da faixa segura',
 *       alertTitle: capReached ? 'Dose máxima diária atingida' : null,
 *       alertDetail: capReached ? `Dose limitada ao teto de ${MAX_DAILY_MG} mg/dia.` : null,
 *       primaryValue: `${formatPtBr(doseMl, 2)} mL / dose`,
 *       primaryUnit: `A cada ${24 / DOSES_PER_DAY}h`,
 *       secondaryValue: `${formatPtBr(doseMg, 0)} mg/dose (${formatPtBr(finalDailyMg, 0)} mg/dia)`,
 *       details: [
 *         { label: 'Dose diária total', value: `${formatPtBr(finalDailyMg, 0)} mg/dia` },
 *         { label: 'Frequência', value: `${DOSES_PER_DAY}× ao dia` },
 *       ],
 *       clinicalNotes: ['Conferir tempo de tratamento e histórico de alergias.'],
 *       recordLines: [`Dose: ${formatPtBr(doseMl, 2)} mL (${formatPtBr(doseMg, 0)} mg) ${DOSES_PER_DAY}x/dia.`],
 *     };
 *   },
 * }
 */
