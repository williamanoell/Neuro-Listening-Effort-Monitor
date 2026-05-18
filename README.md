<div align="center">

<img src="public/favicon.svg" width="90" height="90" alt="NLEM Logo"/>

# NEURO-LEM
### Neuro Listening Effort Monitor

**Plataforma científica de monitoramento de esforço auditivo em tempo real**

[![Angular](https://img.shields.io/badge/Angular-21-DD0031?style=for-the-badge&logo=angular&logoColor=white)](https://angular.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Angular Material](https://img.shields.io/badge/Material-21-009688?style=for-the-badge&logo=material-design&logoColor=white)](https://material.angular.io)
[![Chart.js](https://img.shields.io/badge/Chart.js-4.x-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white)](https://www.chartjs.org)
[![RxJS](https://img.shields.io/badge/RxJS-7.8-B7178C?style=for-the-badge&logo=reactivex&logoColor=white)](https://rxjs.dev)

</div>

---

## 🧬 O que é Esforço Auditivo?

Ouvir parece simples — mas para o cérebro, é uma tarefa que exige esforço.

Em condições ideais (silêncio, boa audição, sinal claro), compreender a fala é quase automático. Porém, quando surgem obstáculos — **ruído ambiente**, **reverberação**, **perda auditiva** ou **fadiga cognitiva** — o sistema nervoso central precisa mobilizar recursos cognitivos adicionais para preencher as lacunas do sinal degradado. Esse custo cognitivo é chamado de **esforço auditivo** (*listening effort*).

> 🧠 **Definição:** Esforço auditivo é a quantidade de recursos atencionais e cognitivos deliberadamente alocados para a compreensão da fala quando o processamento automático é insuficiente.
>
> — *Pichora-Fuller et al., 2016 — Ease of Language Understanding (ELU) Model*

---

### 🔍 Por que isso importa clinicamente?

O esforço auditivo tem implicações diretas na qualidade de vida e na saúde cognitiva:

| Situação | Efeito |
|----------|--------|
| 🏫 Sala de aula ruidosa | Alunos com perda auditiva se fatigam mais rápido e aprendem menos |
| 👴 Envelhecimento auditivo | Idosos gastam mais esforço cognitivo ouvindo, reduzindo memória de trabalho |
| 🎧 Usuários de AASI / IC | Mesmo com amplificação, o esforço residual persiste — difícil de medir clinicamente |
| 🏥 Triagem audiológica | Métricas convencionais (audiograma) não capturam o esforço — há perda "silenciosa" de função |

O grande desafio é que **o esforço auditivo não é diretamente observável**. Não existe um audiômetro de esforço. É necessário medir **correlatos fisiológicos indiretos** — e é exatamente isso que o NEURO-LEM faz.

---

### 📡 Como o esforço auditivo é medido?

A literatura científica consolidou três grandes biomarcadores para inferir esforço auditivo:

```
┌─────────────────────────────────────────────────────────────────────┐
│                    BIOMARCADORES DE ESFORÇO AUDITIVO                │
├──────────────────┬──────────────────────────────────────────────────┤
│  🔵 EEG          │ Aumento da potência theta (4–8 Hz) frontal e      │
│                  │ redução do alpha (8–13 Hz) occipital — padrão     │
│                  │ clássico de carga cognitiva elevada               │
├──────────────────┼──────────────────────────────────────────────────┤
│  👁️ Pupilometria │ A pupila dilata sob demanda cognitiva via locus   │
│                  │ coeruleus (noradrenalina) — o PDI (Pupil          │
│                  │ Dilation Index) é correlato robusto e não-invasivo│
├──────────────────┼──────────────────────────────────────────────────┤
│  ❤️ HRV          │ Esforço cognitivo reduz a variabilidade da         │
│                  │ frequência cardíaca (HRV) — reflexo do balanço    │
│                  │ simpático/parassimpático sob estresse cognitivo   │
└──────────────────┴──────────────────────────────────────────────────┘
```

> 📖 **Referências-chave:** Picou (2016); Ohlenforst et al. (2017); Wendt et al. (2016); Zekveld et al. (2010, 2018)

---

## 🎯 O que é o NEURO-LEM?

O **NEURO-LEM** é uma plataforma científica web que integra os três biomarcadores acima em um único ambiente de monitoramento. Ela foi desenvolvida para **pesquisadores e clínicos da área de audiologia cognitiva** que precisam:

- ✅ Monitorar sinais fisiológicos em tempo real durante tarefas auditivas
- ✅ Quantificar e visualizar o índice de esforço auditivo de forma multidimensional
- ✅ Controlar variáveis experimentais (SNR, condição de escuta) de forma dinâmica
- ✅ Registrar e exportar sessões de coleta para análise offline

Em vez de equipamentos de laboratório separados e softwares proprietários, o NEURO-LEM oferece um **painel unificado** com visualizações científicas em tempo real — tudo em uma interface web moderna e responsiva.

---

## 📊 Módulos da Plataforma

<table>
<tr>
<td width="50%">

### 🏠 Dashboard Central
Visão consolidada de todos os sinais em tempo real. O pesquisador acompanha o **índice de esforço agregado** (0–100%), vê a linha do tempo de cada modalidade e ajusta as condições experimentais via controles interativos:
- SNR ajustável de -10 a +30 dB
- Nível de esforço esperado (baixo / moderado / alto)
- Indicadores de inteligibilidade de fala e carga cognitiva

</td>
<td width="50%">

### 🔵 Módulo EEG
Análise espectral completa da atividade cerebral:
- Série temporal multicanal (8 eletrodos: Fp1, Fp2, F3, F4, C3, C4, P3, P4)
- Potência por banda (delta, theta, alpha, beta, gamma)
- Gráfico radar das bandas espectrais
- Topografia cortical em tempo real

</td>
</tr>
<tr>
<td width="50%">

### 👁️ Módulo Pupilometria
Curva de dilatação pupilar binocular com:
- Diâmetro esquerdo e direito sobrepostos
- Desvio em relação à linha de base
- Índice de Dilatação Pupilar (PDI)
- Histograma de distribuição do diâmetro

</td>
<td width="50%">

### 📈 Módulo de Análise
Correlações cruzadas entre modalidades ao longo da sessão:
- Correlação EEG × Pupilometria × HRV
- Distribuição temporal do índice de esforço
- Estatísticas descritivas por janela de tempo

</td>
</tr>
<tr>
<td width="50%">

### 📁 Gestão de Sessões
Registro completo de cada coleta:
- Criação de sessão com ID do participante e notas
- Resumo estatístico automático (média, mínimo, máximo, distribuição)
- Exportação em **CSV**, **JSON** e **relatório TXT**

</td>
<td width="50%">

### 🔐 Autenticação de Pesquisadores
Acesso restrito a pesquisadores cadastrados com:
- Login com e-mail institucional
- Token de sessão via interceptor HTTP
- Guards de rota (authGuard / guestGuard)

</td>
</tr>
</table>

---

## ⚙️ Stack Tecnológica

```
Frontend
├── Angular 21          — Standalone Components, Signals, lazy loading
├── TypeScript 5.9      — Tipagem estrita
├── Angular Material 21 — Tema dark M2, paleta cyan
├── RxJS 7.8            — BehaviorSubject, Observables, operadores reativos
├── Chart.js 4          — Gráficos de série temporal, radar, doughnut, scatter
├── D3.js 7             — Visualizações customizadas
└── SCSS / Glassmorphism — Tema futurista, CSS custom properties, animações

Simulação de Dados (modo desenvolvimento)
├── Geração a 50 Hz via setInterval
├── Ruído gaussiano com SNR configurável
├── Artefatos EEG realistas (piscadas, movimentos oculares)
└── Correlação fisiológica entre modalidades simuladas
```

---

## 🚀 Como Executar

**Pré-requisitos:** Node.js ≥ 20, npm ≥ 10, Angular CLI ≥ 21

```bash
# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento
ng serve

# Abrir no navegador → http://localhost:4200
```

### Credenciais de acesso (desenvolvimento)

| Pesquisador | E-mail | Senha |
|-------------|--------|-------|
| Ana Lima | `ana.lima@neurolab.br` | `neuro@2025` |
| Carlos Mendes | `carlos.mendes@puc.br` | `neuro@2025` |

---

## 🏗️ Estrutura do Projeto

```
src/
├── app/
│   ├── core/
│   │   ├── models/          # EEGSample, PupillometrySample, BioSignalSnapshot...
│   │   ├── services/        # BiosignalSimulator, Auth, Session, Export
│   │   ├── guards/          # authGuard, guestGuard
│   │   └── interceptors/    # authInterceptor (Bearer token)
│   ├── layout/shell/        # Shell com sidebar colapsível
│   └── features/
│       ├── auth/            # Login (Reactive Forms)
│       ├── dashboard/       # Visão geral + controles experimentais
│       ├── eeg/             # Módulo EEG completo
│       ├── pupillometry/    # Módulo pupilométrico
│       ├── analysis/        # Análise e correlações
│       └── sessions/        # Gestão de sessões + exportação
└── styles.scss              # Tema global (glassmorphism, Material dark, animações)
```

---

## 🎨 Interface

A UI foi projetada para **ambientes de laboratório** com iluminação controlada, adotando estética neuro-científica futurista:

- **Paleta**: preto espacial `#050a12` → azul profundo `#0d1f3c` com acentos em ciano `#00d4ff`
- **Glassmorphism**: cards com `backdrop-filter: blur` e bordas translúcidas
- **Tipografia**: Inter (UI geral) · JetBrains Mono (valores numéricos) · Rajdhani (títulos científicos)
- **Feedback visual**: pulso de sinal *live*, ondas EEG decorativas, animações de transição

---

<div align="center">

**NEURO-LEM** · Plataforma de Pesquisa em Audiologia Cognitiva

*"Hearing is easy. Listening is hard."*

Desenvolvido com Angular 21 · TypeScript · Angular Material

</div>
