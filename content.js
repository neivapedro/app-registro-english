// Conteúdo da metodologia CIMV 5.0 (Curso de Inglês Mairo Vergara 5.0).
// Fonte: central de ajuda oficial (ajuda.mairovergara.com).
(function () {
  const PROFILES = ["Pedro Neiva", "Karoline Alcantara"];

  // Etapa 6 tem 3 módulos; numeração 38–40 assumida (continuação da 37).
  const STAGES = [
    {
      n: 1, name: "Fundação", from: 1, to: 9, months: "~2 meses",
      resumo: "Estudo de texto com áudio + Anki + Playlist. Meta: ~680 frases no Anki.",
    },
    {
      n: 2, name: "Mineração", from: 10, to: 14, months: "~2 meses",
      resumo: "Continua o texto com áudio e começa a mineração: 10 frases por dia.",
    },
    {
      n: 3, name: "Mar", from: 15, to: 26, months: "~3,5 meses",
      resumo: "1 h de Mar por dia + mineração. Meta: 100 h e 100 dias de Mar.",
    },
    {
      n: 4, name: "Transição Monolíngue", from: 27, to: 34, months: "~3,5 meses",
      resumo: "Mineração passa a ser monolíngue (definições em inglês) + Mar.",
    },
    {
      n: 5, name: "Monolíngue", from: 35, to: 37, months: "sem prazo",
      resumo: "Tudo em inglês. Mar diário + mineração monolíngue.",
    },
    {
      n: 6, name: "Escrita e Fala", from: 38, to: 40, months: "sem prazo",
      resumo: "Output Practice Decks, Decks Temáticos e prática com IA.",
    },
  ];

  // Passos do estudo de texto com áudio (etapas 1 e 2), na ordem oficial.
  const TEXT_STEPS = [
    { id: "audio", label: "Ouvir o áudio do texto", hint: "1 ou 2 vezes, ANTES da aula. Não precisa entender." },
    { id: "video", label: "Assistir à videoaula do texto", hint: "1 vez, com atenção." },
    { id: "linha", label: "Estudar linha por linha", hint: "10–15 min. Compare com a tradução; foque no sentido." },
    { id: "texto_audio", label: "Ler e ouvir ao mesmo tempo", hint: "5 a 10 vezes, na aba “Texto + Áudio”." },
    { id: "so_audio", label: "Escutar só o áudio", hint: "5 a 10 vezes, sem o texto." },
    { id: "playlist_add", label: "Adicionar o áudio à Playlist", hint: "Aba “Áudios” abaixo da videoaula." },
  ];

  const ANKI_STEP = {
    id: "anki_frases",
    label: "Adicionar as frases do texto no Anki",
    hint: "Etapa 1: todas as frases do texto (~85 por texto).",
  };

  const AULAS_STEP = { id: "aulas", label: "Assistir às aulas do módulo", hint: "" };

  const MODULE_NOTES = {
    15: "Módulo 15 (7 dias): NÃO precisa minerar. Faça juntos: 1 h de Mar por dia, revisar o Anki e assistir às aulas. Aqui as aulas explicam como fazer o Mar.",
    16: "A partir deste módulo a mineração volta e segue até o fim do curso.",
    22: "Aula “Os 4 níveis do listening” está neste módulo.",
    35: "Aula “Funcionamento da Etapa 5”: ~2000 h de Mar levam a um ótimo listening.",
  };

  // Metas oficiais por etapa. Cada meta usa uma métrica calculada no app.
  // m: modulos | frases (na etapa) | frasesTotal | marH (na etapa) | marHTotal | marDias (na etapa)
  const GOALS = {
    1: [
      { m: "modulos", t: 9, label: "Módulos concluídos (8 textos)" },
      { m: "frases", t: 680, label: "Frases no Anki (~680)" },
    ],
    2: [
      { m: "modulos", t: 5, label: "Módulos concluídos (5 textos)" },
      { m: "frases", t: 500, label: "Frases mineradas na etapa" },
      { m: "frasesTotal", t: 1000, label: "Frases acumuladas (~1000)" },
    ],
    3: [
      { m: "modulos", t: 12, label: "Módulos concluídos" },
      { m: "marH", t: 100, label: "Horas de Mar (~100)", unit: "h" },
      { m: "marDias", t: 100, label: "Dias de Mar (~100)" },
      { m: "frases", t: 1000, label: "Frases mineradas na etapa" },
      { m: "frasesTotal", t: 2000, label: "Frases acumuladas (~2000)" },
    ],
    4: [
      { m: "modulos", t: 8, label: "Módulos concluídos" },
      { m: "frases", t: 500, label: "Frases monolíngues mineradas" },
      { m: "frasesTotal", t: 2500, label: "Frases acumuladas (~2500)" },
      { m: "marH", t: 50, label: "Novas horas de Mar (~50)", unit: "h" },
      { m: "marHTotal", t: 150, label: "Horas de Mar acumuladas (~150)", unit: "h" },
    ],
    5: [
      { m: "modulos", t: 3, label: "Módulos concluídos" },
      { m: "marHTotal", t: 2000, label: "Horas de Mar (referência ~2000)", unit: "h" },
    ],
    6: [
      { m: "modulos", t: 3, label: "Módulos concluídos" },
    ],
  };

  // Aulas por etapa (fonte: "Estrutura e carga horária dos cursos", central de ajuda oficial).
  // Total: 314 aulas. A divisão por módulo não é publicada: o app distribui por igual e
  // você ajusta cada módulo colando os títulos reais das aulas (Editar aulas).
  const LESSONS_PER_STAGE = { 1: 95, 2: 65, 3: 69, 4: 41, 5: 14, 6: 30 };

  // Quantidade de aulas já confirmada por módulo (portal do CIMV 5.0).
  // Os módulos que não estão aqui usam estimativa até você confirmar em Ajustes.
  const KNOWN_LESSONS = { 1: 9, 2: 8 };

  window.CIMV = { PROFILES, LESSONS_PER_STAGE, KNOWN_LESSONS, STAGES, TEXT_STEPS, ANKI_STEP, AULAS_STEP, MODULE_NOTES, GOALS, ANKI_TARGET: 10000, ANKI_MONO_TARGET: 7000, LAST_MODULE: 40 };
})();
