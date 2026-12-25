/**
 * Regras de cálculo pediátrico isoladas — Calculadora Pediátrica de Doses (APS)
 *
 * Referência clínica completa:
 * Protocolo de Enfermagem na Atenção Básica/Primária — Saúde da Criança e do Adolescente
 * COREN/RS (2020 / adaptado TelessaúdeRS & Ministério da Saúde).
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

export function formatDropsLabel(drops) {
  const formatted = formatPtBr(drops, 1, 0);
  const unit = drops < 2 ? 'gota' : 'gotas';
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
    doseRuleSummary: '200 mcg/kg · dose única · arredondado em 0,5 cp',
    eligibilitySummary: 'Idade ≥ 5 anos (60 meses) e peso ≥ 15 kg',
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 37 (pág. 89) e Quadro 44 (pág. 101)',
    indications: [
      'Ascaridíase (dose única)',
      'Tricuríase (dose única)',
      'Estrongiloidíase (dose única ou por 2 dias)',
      'Larva migrans (dose única — avaliar critérios)',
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
          'Posologia conforme parasitose: dose única (ascaridíase/tricuríase/larva migrans) ou por 2 dias (estrongiloidíase).',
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
    shortName: 'Metronidazol (Giard.)',
    presentation: 'Metronidazol suspensão oral 40 mg/mL (15 mg/kg)',
    route: 'Via oral',
    category: 'Antiparasitário',
    doseRuleSummary: 'Peso × 0,375 mL (15 mg/kg ÷ 40 mg/mL)',
    eligibilitySummary: 'Teto: 6,25 mL (250 mg) · Contraindicado < 1 ano',
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 37 (pág. 89)',
    indications: [
      'Giardíase (15 mg/kg/dia, 3×/dia, por 5 a 7 dias)',
      'Cálculo padrão em mL com teto de segurança (250 mg)',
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
          'No Quadro 37 do protocolo COREN/RS, o metronidazol 15 mg/kg/dia para giardíase é fracionado em 3×/dia (máx. 250 mg/dose), por 5 a 7 dias.',
          'Confirmar concentração exata do frasco disponível na unidade antes de orientar a família.',
        ],
        recordLines: [
          `Cálculo bruto: ${formatPtBr(weightKg, 2)} kg × 0,375 = ${formatPtBr(rawVolumeMl, 2)} mL (${formatPtBr(rawDoseMg, 1)} mg).`,
          capReached
            ? 'TETO ATINGIDO: volume travado em 6,25 mL (250 mg).'
            : `Volume final: ${formatPtBr(finalVolumeMl, 2)} mL (${formatPtBr(finalDoseMg, 1)} mg).`,
          ...(underOneYearWarning
            ? ['Alerta clínico: criança < 1 ano — verificar contraindicação etária conforme protocolo.']
            : []),
        ],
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
    doseRuleSummary: '50 mg/kg/dia · dividir em 3×/dia (7 a 10 dias)',
    eligibilitySummary: 'Contraindicado em menores de 1 ano',
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 34 (pág. 87) e Quadro 37 (pág. 89)',
    indications: ['Amebíase intestinal (Entamoeba histolytica)'],
    calculate({ totalMonths, weightKg, hasAgeInput, hasWeightInput }) {
      const MG_PER_KG_DAY = 50;
      const MG_PER_ML = 40;
      const DOSES_PER_DAY = 3;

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
          alertDetail: `Idade informada: ${totalMonths} ${totalMonths === 1 ? 'mês' : 'meses'}. Segundo o Quadro 37 (pág. 89), o metronidazol é contraindicado em menores de 1 ano.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: `${totalMonths} meses`, ok: false },
            { label: 'Critério mínimo', value: '≥ 1 ano (12 meses)', ok: false },
          ],
          recordLines: ['Metronidazol (amebíase): CONTRAINDICADO (< 1 ano de idade).'],
        };
      }

      const dailyMg = weightKg * MG_PER_KG_DAY;
      const dailyMl = dailyMg / MG_PER_ML;
      const doseMg = dailyMg / DOSES_PER_DAY;
      const doseMl = dailyMl / DOSES_PER_DAY;

      return {
        status: 'ok',
        eligible: true,
        badgeText: 'Indicado · 3× ao dia',
        primaryValue: `${formatPtBr(doseMl, 2)} mL / dose`,
        secondaryValue: `${formatPtBr(doseMg, 0)} mg/dose de 8/8h (${formatPtBr(dailyMl, 2)} mL / ${formatPtBr(dailyMg, 0)} mg/dia)`,
        details: [
          { label: 'Dose diária total (50 mg/kg/dia)', value: `${formatPtBr(dailyMg, 0)} mg/dia (${formatPtBr(dailyMl, 2)} mL/dia)` },
          { label: 'Dose por tomada (3×/dia)', value: `${formatPtBr(doseMg, 0)} mg (${formatPtBr(doseMl, 2)} mL)` },
          { label: 'Duração (Quadro 37)', value: '7 a 10 dias' },
        ],
        clinicalNotes: [
          'Usar na amebíase (trofozoítos de E. histolytica ou falha no tratamento de disenteria por Shigella sp.).',
          'O protocolo não especifica teto no quadro de amebíase; confirmar teto máximo adulto/pediátrico com médico quando peso elevado.',
        ],
        recordLines: [
          `Amebíase (50 mg/kg/dia): ${formatPtBr(doseMl, 2)} mL (${formatPtBr(doseMg, 0)} mg) VO de 8/8h por 7 a 10 dias.`,
          `Total diário: ${formatPtBr(dailyMl, 2)} mL/dia (${formatPtBr(dailyMg, 0)} mg/dia).`,
        ],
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
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 37 (pág. 89)',
    indications: [
      'Ascaridíase (dose única)',
      'Tricuríase (dose única)',
      'Estrongiloidíase (1×/dia por 3 dias)',
    ],
    calculate({ totalMonths, hasAgeInput }) {
      if (!hasAgeInput) {
        return { status: 'incomplete', message: 'Informe a idade da criança para validar a indicação.' };
      }

      if (totalMonths < 24) {
        return {
          status: 'contraindicated',
          eligible: false,
          badgeText: 'Não indicado',
          alertTitle: 'Contraindicado abaixo de 2 anos de idade',
          alertDetail: `Idade informada: ${totalMonths} meses. Segundo o Quadro 37 (pág. 89), albendazol é contraindicado em menores de 2 anos.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: `${totalMonths} meses`, ok: false },
            { label: 'Critério mínimo', value: '≥ 2 anos (24 meses)', ok: false },
          ],
          recordLines: ['Albendazol: CONTRAINDICADO (< 2 anos de idade).'],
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
          'Preferencialmente administrar com alimentos gordurosos em parasitoses teciduais, conforme protocolo local.',
        ],
        recordLines: [
          'Albendazol 400 mg (10 mL suspensão 40 mg/mL ou 1 cp) VO.',
          'Duração: dose única (ascaridíase/tricuríase) ou 1×/dia por 3 dias (estrongiloidíase).',
        ],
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
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 37 (pág. 89)',
    indications: ['Giardíase (Giardia lamblia) — por 5 dias'],
    calculate({ totalMonths, weightKg, hasAgeInput, hasWeightInput }) {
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
          alertDetail: `Idade informada: ${totalMonths} meses. O Quadro 37 contraindica albendazol em menores de 2 anos.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: `${totalMonths} meses`, ok: false },
            { label: 'Critério mínimo', value: '≥ 2 anos (24 meses)', ok: false },
          ],
          recordLines: ['Albendazol (giardíase): CONTRAINDICADO (< 2 anos de idade).'],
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

      return {
        status: capReached ? 'warning' : 'ok',
        eligible: true,
        capReached,
        badgeText: capReached ? 'Dose máxima (teto) atingida' : 'Dentro da faixa segura',
        alertTitle: capReached ? 'Dose máxima diária (teto) atingida' : null,
        alertDetail: capReached
          ? `A faixa calculada atingiu ou ultrapassou o teto de 400 mg/dia (10 mL/dia da suspensão 40 mg/mL).`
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
        recordLines: [
          `Albendazol (giardíase, 10–15 mg/kg/dia): ${valueLabel} (${formatPtBr(minMg, 0)}–${formatPtBr(maxMg, 0)} mg/dia) por 5 dias.`,
          ...(capReached ? ['Teto máximo diário aplicado: 400 mg/dia (10 mL).'] : []),
        ],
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
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 37 (pág. 89)',
    indications: ['Teníase (Taenia solium / Taenia saginata) — por 3 dias'],
    calculate({ totalMonths, weightKg, hasAgeInput, hasWeightInput }) {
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
          alertDetail: `Idade informada: ${totalMonths} meses. O Quadro 37 contraindica albendazol em menores de 2 anos.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: `${totalMonths} meses`, ok: false },
            { label: 'Critério mínimo', value: '≥ 2 anos (24 meses)', ok: false },
          ],
          recordLines: ['Albendazol (teníase): CONTRAINDICADO (< 2 anos de idade).'],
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
        recordLines: [
          `Albendazol (teníase): ${formatPtBr(doseMl, 0)} mL (${doseMg} mg/dia ou ${doseCp}) VO por 3 dias.`,
        ],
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
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 44 (pág. 101)',
    indications: ['Larva migrans cutânea (bicho geográfico) — por 3 dias'],
    calculate({ totalMonths, weightKg, hasAgeInput, hasWeightInput }) {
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
          alertDetail: `Idade informada: ${totalMonths} meses. O Quadro 44 (pág. 101) contraindica uso em menores de 2 anos; encaminhar para avaliação médica.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: `${totalMonths} meses`, ok: false },
            { label: 'Critério mínimo', value: '> 2 anos (> 24 meses)', ok: false },
          ],
          recordLines: ['Albendazol (larva migrans): NÃO INDICADO (≤ 2 anos). Encaminhar para avaliação médica.'],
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

      return {
        status: capReached ? 'warning' : 'ok',
        eligible: true,
        capReached,
        badgeText: capReached ? 'Dose máxima (teto) atingida' : 'Dentro da faixa segura',
        alertTitle: capReached ? 'Dose máxima diária (teto) atingida' : null,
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
        recordLines: [
          `Albendazol (larva migrans, 10–15 mg/kg/dia): ${valueLabel} (${formatPtBr(minMg, 0)}–${formatPtBr(maxMg, 0)} mg/dia) por 3 dias.`,
        ],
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
    doseRuleSummary: '1 gota/kg/dose · 6/6h · máx. 75 mg/kg/dia',
    eligibilitySummary: 'Contraindicado em hepatopatias',
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadros 20–22, 30, 31, 39, 43–45 (págs. 68–108)',
    indications: [
      'Febre (T. axilar ≥ 38 °C e desconforto)',
      'IVAS, dor de garganta, dor de ouvido, hordéolo, varicela, estomatite e paroníquia',
    ],
    calculate({ weightKg, hasWeightInput }) {
      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return { status: 'incomplete', message: 'Informe o peso da criança para calcular as gotas.' };
      }

      const dropsRaw = weightKg * 1;
      const drops = Math.round(dropsRaw);
      const maxDailyMg = weightKg * 75;
      // 200 mg/mL ≈ 20 gotas/mL ≈ 10 mg/gota
      const doseMgApprox = drops * 10;
      const dailyMgApprox = doseMgApprox * 4;
      const capReached = dailyMgApprox > maxDailyMg;

      return {
        status: capReached ? 'warning' : 'ok',
        eligible: true,
        capReached,
        badgeText: capReached ? 'Dose máxima (teto) atingida' : 'Dentro da faixa segura',
        alertTitle: capReached ? 'Atenção ao teto diário (75 mg/kg/dia)' : null,
        alertDetail: capReached
          ? `A estimativa diária em 4 tomadas ultrapassou ${formatPtBr(maxDailyMg, 0)} mg/dia. Confirme a dose exata.`
          : null,
        primaryValue: `${formatDropsLabel(drops)} / dose`,
        secondaryValue: `A cada 6 horas (se dor ou febre) · até 3 dias · Teto: ${formatPtBr(maxDailyMg, 0)} mg/dia`,
        details: [
          { label: 'Regra do protocolo', value: '1 gota/kg/dose (6/6h)' },
          { label: 'Dose calculada (arredondada)', value: `${formatDropsLabel(drops)} (~${formatPtBr(doseMgApprox, 0)} mg/dose)` },
          { label: 'Teto diário (75 mg/kg/dia)', value: `${formatPtBr(maxDailyMg, 0)} mg/dia`, ok: !capReached },
          { label: 'Duração máxima', value: 'Até 3 dias (reavaliar em 24–48 h)' },
        ],
        clinicalNotes: [
          'ATENÇÃO: contraindicado em hepatopatias e história pregressa de problemas hepáticos (Quadro 31, pág. 83).',
          'Evitar antitérmicos sem busca do foco infeccioso para não mascarar quadros graves.',
        ],
        recordLines: [
          `Paracetamol 200 mg/mL (gotas): ${formatDropsLabel(drops)} VO de 6/6h se dor ou febre, por até 3 dias.`,
          `Teto diário de segurança (75 mg/kg/dia): ${formatPtBr(maxDailyMg, 0)} mg/dia.`,
        ],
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
    doseRuleSummary: '1 gota / 2 kg / dose · 6/6h (se dor ou febre)',
    eligibilitySummary: 'Indicado ≥ 3 meses · Contraindicado em doenças hematológicas',
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadros 20–22, 30, 31, 39, 43 (págs. 68–100)',
    indications: [
      'Febre (T. axilar ≥ 38 °C e desconforto)',
      'IVAS, dor de garganta, dor de ouvido, hordéolo e varicela',
    ],
    calculate({ totalMonths, weightKg, hasAgeInput, hasWeightInput }) {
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
          alertDetail: `Idade informada: ${totalMonths} ${totalMonths === 1 ? 'mês' : 'meses'}. O protocolo indica Dipirona 500 mg/mL apenas para crianças maiores de 3 meses.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: `${totalMonths} meses`, ok: false },
            { label: 'Critério mínimo', value: '≥ 3 meses', ok: false },
          ],
          recordLines: ['Dipirona 500 mg/mL (gotas): NÃO INDICADA (< 3 meses de idade).'],
        };
      }

      const rawDrops = weightKg / 2;
      const drops = Math.max(1, Math.round(rawDrops));
      // 500 mg/mL ≈ 20 gotas/mL ≈ 25 mg/gota
      const doseMgApprox = drops * 25;

      return {
        status: 'ok',
        eligible: true,
        badgeText: 'Indicado · 6/6h',
        primaryValue: `${formatDropsLabel(drops)} / dose`,
        secondaryValue: `A cada 6 horas (se dor ou febre) · até 3 dias (~${formatPtBr(doseMgApprox, 0)} mg/dose)`,
        details: [
          { label: 'Regra do protocolo', value: '1 gota / 2 kg / dose (6/6h)' },
          { label: 'Cálculo exato', value: `${formatPtBr(weightKg, 2)} ÷ 2 = ${formatPtBr(rawDrops, 2)} gotas` },
          { label: 'Dose arredondada', value: formatDropsLabel(drops) },
          { label: 'Duração máxima', value: 'Até 3 dias (reavaliar em 24–48 h)' },
        ],
        clinicalNotes: [
          'ATENÇÃO: contraindicada em risco de doenças hematológicas e história pregressa de problemas sanguíneos (Quadro 31, pág. 83).',
          'Reavaliar o quadro em 24 a 48 horas e pesquisar foco infeccioso.',
        ],
        recordLines: [
          `Dipirona 500 mg/mL (gotas): ${formatDropsLabel(drops)} VO de 6/6h se dor ou febre, por até 3 dias.`,
          'Critério etário atendido: idade ≥ 3 meses.',
        ],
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
    doseRuleSummary: '1 gota/kg/dose · 6/6h ou 8/8h · máx. 40 mg/kg/dia',
    eligibilitySummary: 'Indicado ≥ 6 meses · PROIBIDO se suspeita de dengue',
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadros 21, 22, 30, 31, 44 (págs. 69–101)',
    indications: [
      'Febre / dor de garganta / resfriado (6/6h, até 3 dias)',
      'Dor de ouvido / paroníquia aguda (8/8h, até 3 dias)',
    ],
    calculate({ totalMonths, weightKg, hasAgeInput, hasWeightInput }) {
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
          alertDetail: `Idade informada: ${totalMonths} ${totalMonths === 1 ? 'mês' : 'meses'}. O protocolo proíbe o uso de ibuprofeno em menores de 6 meses.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: `${totalMonths} meses`, ok: false },
            { label: 'Critério mínimo', value: '≥ 6 meses', ok: false },
          ],
          recordLines: ['Ibuprofeno 50 mg/mL (gotas): CONTRAINDICADO (< 6 meses de idade).'],
        };
      }

      const drops = Math.round(weightKg * 1);
      const maxDailyMg = weightKg * 40;
      // 50 mg/mL ≈ 20 gotas/mL ≈ 2,5 mg/gota (10 mg/mL? Não, 50/20 = 2,5 mg/gota; ou alguns frascos 10 gotas/mL = 5 mg/gota)
      return {
        status: 'ok',
        eligible: true,
        badgeText: 'Indicado · Ver alerta dengue',
        extraWarning:
          'NÃO UTILIZAR EM SUSPEITA DE DENGUE OU ARBOVIROSE. Confirmar sempre se há sinais de arbovirose antes de prescrever.',
        primaryValue: `${formatDropsLabel(drops)} / dose`,
        secondaryValue: `6/6h (febre/resfriado) ou 8/8h (otite/paroníquia) · Teto: ${formatPtBr(maxDailyMg, 0)} mg/dia`,
        details: [
          { label: 'Regra do protocolo', value: '1 gota/kg/dose' },
          { label: 'Dose calculada', value: formatDropsLabel(drops) },
          { label: 'Teto diário (40 mg/kg/dia)', value: `${formatPtBr(maxDailyMg, 0)} mg/dia` },
          { label: 'Duração máxima', value: 'Até 3 dias (reavaliar em 24–48 h)' },
        ],
        clinicalNotes: [
          'Proibido em menores de 6 meses e em casos de suspeita de dengue ou arboviroses.',
          'Conferir o gotejamento do fabricante no frasco (gotas/mL) quando calcular em mg.',
        ],
        recordLines: [
          `Ibuprofeno 50 mg/mL (gotas): ${formatDropsLabel(drops)} VO (6/6h ou 8/8h conforme indicação), por até 3 dias.`,
          `Teto diário (40 mg/kg/dia): ${formatPtBr(maxDailyMg, 0)} mg/dia. Descartada suspeita de dengue.`,
        ],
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
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 33 (pág. 86)',
    indications: ['Diarreia aguda sem desidratação (Plano A)'],
    calculate({ totalMonths, hasAgeInput }) {
      if (!hasAgeInput) {
        return { status: 'incomplete', message: 'Informe a idade da criança para definir o volume do Plano A.' };
      }

      let rangeLabel = '';
      let band = '';
      if (totalMonths < 12) {
        rangeLabel = '50 a 100 mL';
        band = 'Menores de 1 ano';
      } else if (totalMonths <= 120) {
        rangeLabel = '100 a 200 mL';
        band = 'De 1 a 10 anos';
      } else {
        rangeLabel = 'À vontade (o que aceitar)';
        band = 'Maiores de 10 anos';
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
        recordLines: [
          `SRO Plano A (${band}): oferecer ${rangeLabel} após cada evacuação diarreica.`,
        ],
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
    doseRuleSummary: '50 a 100 mL/kg (média 75 mL/kg) em 4–6 h',
    eligibilitySummary: 'Realizado no estabelecimento de saúde',
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 34 (pág. 87)',
    indications: ['Diarreia com desidratação leve a moderada (Plano B)'],
    calculate({ weightKg, hasWeightInput }) {
      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return { status: 'incomplete', message: 'Informe o peso da criança para calcular o volume de reidratação.' };
      }

      const minMl = weightKg * 50;
      const avgMl = weightKg * 75;
      const maxMl = weightKg * 100;

      return {
        status: 'ok',
        eligible: true,
        badgeText: 'Em 4 a 6 horas (UBS)',
        primaryValue: `${formatPtBr(minMl, 0)} a ${formatPtBr(maxMl, 0)} mL`,
        secondaryValue: `Média recomendada: ${formatPtBr(avgMl, 0)} mL em 4 a 6 horas`,
        details: [
          { label: 'Volume mínimo (50 mL/kg)', value: `${formatPtBr(minMl, 0)} mL` },
          { label: 'Volume médio (75 mL/kg)', value: `${formatPtBr(avgMl, 0)} mL` },
          { label: 'Volume máximo (100 mL/kg)', value: `${formatPtBr(maxMl, 0)} mL` },
          { label: 'Tempo de administração', value: '4 a 6 horas' },
        ],
        clinicalNotes: [
          'A quantidade ingerida dependerá da sede do paciente; reavaliar frequentemente na unidade de saúde.',
          'Se não houver melhora após 6 horas, encaminhar ao hospital de referência para internação.',
          'Em suspeita de dengue, seguir fluxograma específico do Ministério da Saúde.',
        ],
        recordLines: [
          `SRO Plano B: ${formatPtBr(minMl, 0)} a ${formatPtBr(maxMl, 0)} mL (média ${formatPtBr(avgMl, 0)} mL) VO em 4 a 6 horas na unidade.`,
        ],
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
    doseRuleSummary: '1 mg/kg/dia (ou 2–4 mg/kg/dia em BPN/prematuros)',
    eligibilitySummary: 'Conforme fatores de risco (6–24 meses)',
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 16 (pág. 55)',
    indications: [
      'RN a termo AIG em AME sem fator de risco (ciclos entre 6 e 24 meses)',
      'RN a termo AIG com fator de risco (3º ao 24º mês)',
      'RN BPN / prematuro (doses ajustadas no 1º ano)',
    ],
    calculate({ weightKg, hasWeightInput }) {
      if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
        return { status: 'incomplete', message: 'Informe o peso da criança para calcular a dose diária.' };
      }

      const mg1 = weightKg * 1;
      const mg2 = weightKg * 2;
      const mg3 = weightKg * 3;
      const mg4 = weightKg * 4;

      return {
        status: 'ok',
        eligible: true,
        badgeText: 'Profilaxia diária',
        primaryValue: `${formatPtBr(mg1, 1)} mg / dia`,
        secondaryValue: 'Ferro elementar na dose padrão (1 mg/kg/dia)',
        details: [
          { label: 'Padrão / 2º ano (1 mg/kg/dia)', value: `${formatPtBr(mg1, 1)} mg/dia` },
          { label: 'BPN < 2.500 g ou PT 1.500–2.500 g (2 mg/kg)', value: `${formatPtBr(mg2, 1)} mg/dia` },
          { label: 'Prematuro 1.000–1.500 g (3 mg/kg)', value: `${formatPtBr(mg3, 1)} mg/dia` },
          { label: 'Prematuro < 1.000 g (4 mg/kg)', value: `${formatPtBr(mg4, 1)} mg/dia` },
        ],
        clinicalNotes: [
          'RN a termo AIG em AME sem fator de risco: 2 ciclos de 3 meses entre 6 e 24 meses (intervalo de 3 meses).',
          'Evitar ingestão simultânea com leite ou chás (reduzem absorção); preferir associar a fontes de vitamina C.',
          'Converter mg de ferro elementar para gotas/mL conforme a concentração exata do frasco disponível na UBS.',
        ],
        recordLines: [
          `Profilaxia de ferro elementar (1 mg/kg/dia): ${formatPtBr(mg1, 1)} mg/dia VO.`,
          'Se BPN/prematuro no 1º ano, ajustar conforme Quadro 16 (2, 3 ou 4 mg/kg/dia).',
        ],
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
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 45 (pág. 108)',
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
        recordLines: [
          'Nistatina 100.000 UI/mL: aplicar 1 mL na cavidade oral de 6/6h até 48 h após desaparecimento dos sintomas (máx. 14 dias).',
        ],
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
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 42 (pág. 99)',
    indications: ['Pediculose (piolhos e lêndeas)'],
    calculate({ totalMonths, hasAgeInput }) {
      if (hasAgeInput && totalMonths < 2) {
        return {
          status: 'contraindicated',
          eligible: false,
          badgeText: 'Não indicado',
          alertTitle: 'Não recomendado abaixo de 2 meses de idade',
          alertDetail: `Idade informada: ${totalMonths} ${totalMonths === 1 ? 'mês' : 'meses'}. Segundo o Quadro 42 (pág. 99), o uso da permetrina é seguro a partir de 2 meses de vida.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: `${totalMonths} meses`, ok: false },
            { label: 'Critério mínimo', value: '≥ 2 meses', ok: false },
          ],
          recordLines: ['Permetrina 1% loção: NÃO RECOMENDADA (< 2 meses de idade).'],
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
        recordLines: [
          'Permetrina 1% loção (pediculose): aplicar por 10 min, enxaguar com água morna e repetir em 9 dias. Remoção mecânica com pente fino.',
        ],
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
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 42 (pág. 99)',
    indications: ['Escabiose (sarna)'],
    calculate({ totalMonths, hasAgeInput }) {
      if (hasAgeInput && totalMonths < 2) {
        return {
          status: 'contraindicated',
          eligible: false,
          badgeText: 'Não indicado',
          alertTitle: 'Não recomendado abaixo de 2 meses de idade',
          alertDetail: `Idade informada: ${totalMonths} ${totalMonths === 1 ? 'mês' : 'meses'}. Segundo o Quadro 42 (pág. 99), o uso da permetrina é seguro a partir de 2 meses de vida.`,
          primaryValue: 'Contraindicado',
          details: [
            { label: 'Idade informada', value: `${totalMonths} meses`, ok: false },
            { label: 'Critério mínimo', value: '≥ 2 meses', ok: false },
          ],
          recordLines: ['Permetrina 5% loção: NÃO RECOMENDADA (< 2 meses de idade).'],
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
        recordLines: [
          'Permetrina 5% loção (escabiose): aplicar por 8–14 h e enxaguar no banho; considerar repetir em 1–2 semanas.',
          ...(under2Years ? ['Em < 2 anos, incluir couro cabeludo e face (poupar região periocular e perilabial).'] : []),
        ],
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
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 42 (pág. 99)',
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
        recordLines: [
          'Miconazol 2% tópico: aplicar na região de fraldas de 8/8h até resolução do quadro.',
        ],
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
    reference: 'Protocolo Saúde da Criança COREN/RS · Quadro 43 (pág. 100)',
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
        recordLines: [
          "Pasta d'água (óxido de zinco): aplicar 2×/dia nas lesões de varicela até resolução dos sintomas.",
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
 *     const MG_KG_DIA = 50;
 *     const CONCENTRATION_MG_ML = 50;
 *     const DOSES_PER_DAY = 3;
 *     const MAX_DAILY_MG = 1500;
 *     if (!hasWeightInput || !Number.isFinite(weightKg) || weightKg <= 0) {
 *       return { status: 'incomplete', message: 'Informe o peso da criança para calcular a dose.' };
 *     }
 *     const rawDailyMg = weightKg * MG_KG_DIA;
 *     const capReached = rawDailyMg > MAX_DAILY_MG;
 *     const finalDailyMg = capReached ? MAX_DAILY_MG : rawDailyMg;
 *     const doseMg = finalDailyMg / DOSES_PER_DAY;
 *     const doseMl = doseMg / CONCENTRATION_MG_ML;
 *     return {
 *       status: capReached ? 'warning' : 'ok',
 *       eligible: true,
 *       capReached,
 *       badgeText: capReached ? 'Dose máxima (teto) atingida' : 'Dentro da faixa segura',
 *       primaryValue: `${formatPtBr(doseMl, 2)} mL / dose`,
 *       secondaryValue: `${formatPtBr(doseMg, 0)} mg/dose (${formatPtBr(finalDailyMg, 0)} mg/dia)`,
 *       details: [],
 *       clinicalNotes: [],
 *       recordLines: [],
 *     };
 *   },
 * }
 */
