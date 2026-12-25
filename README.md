# Calculadora Pediátrica de Doses (APS)

Aplicação web responsiva (mobile-first e PWA) voltada para enfermeiros e profissionais de saúde da **Atenção Primária à Saúde (APS)**, desenvolvida no padrão visual **zzoapps**.

## Funcionalidades

- **Dados da Criança (Etapa 1):**
  - Idade em **Anos** e **Meses** lado a lado, com conversão automática para idade total em meses.
  - Peso em **kg** com suporte a decimais (vírgula ou ponto).
- **Cálculo Automático por Medicamento (Etapa 2):**
  - **Ivermectina 6 mg (comprimidos):** valida elegibilidade (`≥ 5 anos` / `≥ 60 meses` e `≥ 15 kg`), calcula `200 mcg/kg` (`peso ÷ 30`), arredonda obrigatoriamente para o múltiplo de `0,5` comprimido mais próximo e exibe a dose em `mcg` e número final de comprimidos.
  - **Solução Oral (15 mg / 40 mL):** calcula `peso × 0,375 mL` (`peso × 15 ÷ 40`), com teto de segurança em **6,25 mL (250 mg)** e alerta visual quando atingido.
  - Regras isoladas em `src/data/pediatricDrugs.js`, com modelo comentado para inclusão rápida de novos fármacos pediátricos.
- **Cartão de Resultado (`ResultCard`):** doses em destaque, alertas semânticos (`--color-risk-*`), memória de cálculo e botão **"Copiar resumo para prontuário"**.
- **Compartilhamento (`ShareButton`):** utiliza `navigator.share` no celular e copia o link no desktop.
- **PWA e Deploy Automático:** pronto para uso offline e deploy via GitHub Pages (`.github/workflows/deploy.yml`).

## Desenvolvimento

```bash
npm install
npm run dev
```

## Build de produção

```bash
npm run build
```

## Referência clínica

- *Protocolo de Enfermagem na Atenção Básica/Primária — Saúde da Criança e do Adolescente* (COREN/RS), Quadro 37 (pág. 89).

> **Aviso clínico:** Ferramenta de apoio à decisão. Sempre confirme peso atualizado, idade, contraindicações, concentração disponível e protocolo local/prescrição vigente antes da administração.