// Conteúdo da metodologia CIMV 5.0 (Curso de Inglês Mairo Vergara 5.0).
// Fontes: material do aluno e central de ajuda oficial (ajuda.mairovergara.com).
(function () {
  const PROFILES = ["Pedro Neiva", "Karoline Alcantara"];

  // As 6 fases do curso, com os módulos de cada uma. A Etapa 6 (Escrita e Fala) é a pasta "06 - Final" do curso.
  const STAGES = [
    {
      n: 1, name: "Fundação", emoji: "🧱", color: "#0d9488", color2: "#115e59", from: 1, to: 9, months: "~2 meses", vocab: 1226,
      resumo: "Estudo intensivo de textos com áudio e introdução ao Anki, para construir a base de vocabulário e compreensão oral.",
    },
    {
      n: 2, name: "Mineração", emoji: "⛏️", color: "#d97706", color2: "#92400e", from: 10, to: 14, months: "~2 meses", vocab: 2416,
      resumo: "Extrair frases de textos e áudios reais (mineração de sentenças) para expandir o vocabulário em contexto.",
    },
    {
      n: 3, name: "Mar", emoji: "🌊", color: "#2563eb", color2: "#1e3a8a", from: 15, to: 26, months: "~3,5 meses", vocab: 3500,
      resumo: "Mergulho na imersão com conteúdo nativo (séries, vídeos, podcasts) + aulas de gramática aplicada. A etapa mais importante.",
    },
    {
      n: 4, name: "Transição", emoji: "🔄", color: "#7c3aed", color2: "#4c1d95", from: 27, to: 34, months: "~3,5 meses", vocab: 4500,
      resumo: "Migrar aos poucos dos estudos bilíngues para 100% em inglês: dicionários inglês-inglês, pronúncia e gramática avançada.",
    },
    {
      n: 5, name: "Monolíngue", emoji: "🎯", color: "#db2777", color2: "#831843", from: 35, to: 37, months: "sem prazo definido", vocab: null,
      resumo: "Toda a rotina — leitura, escuta e criação de cartões — 100% em inglês. É aqui que a fluência acontece. Siga até 10 mil cards no Anki (7 mil monolíngues).",
    },
    {
      n: 6, name: "Escrita e Fala", emoji: "🗣️", color: "#65a30d", color2: "#365314", from: 38, to: 38, months: "sem prazo definido", vocab: null,
      resumo: "Aperfeiçoar a escrita e a fala com os Output Practice Decks no Anki (#001 a #008, 589 frases, e os Decks Temáticos) e atividades de escrita e fala.",
    },
  ];

  // Quantidade de aulas de cada módulo (portal do CIMV 5.0). O módulo 35 não tem aulas.
  const KNOWN_LESSONS = {
    1: 9, 2: 8, 3: 7, 4: 6, 5: 7, 6: 8, 7: 7, 8: 7, 9: 8,
    10: 10, 11: 13, 12: 9, 13: 9, 14: 7,
    15: 3, 16: 3, 17: 3, 18: 3, 19: 2, 20: 5, 21: 5, 22: 3, 23: 3, 24: 3, 25: 5, 26: 4,
    27: 5, 28: 5, 29: 4, 30: 4, 31: 4, 32: 4, 33: 4, 34: 4,
    35: 0, 36: 2, 37: 2,
    38: 7,
  };

  // Títulos conhecidos das aulas (pasta do curso). Vazio = "Aula N".
  const LESSON_TITLES = {
    38: ["", "Output Practice na prática: como usar a técnica", "Output Practice Deck #002 (instruções de uso)", "Output Practice Decks #003 e #004 (instruções de uso)",
      "Output Practice Deck #005 (instruções de uso)", "Output Practice Decks #006, #007 e #008 (instruções de uso)", "Decks Temáticos de Output Practice"],
  };

  // Passos de cada aula na Fundação e na Mineração, ligados às fases do método.
  const TEXT_STEPS = [
    { id: "audio", label: "Ouvir o áudio do texto", hint: "1 ou 2 vezes, antes da aula. Não precisa entender." },
    { id: "video", label: "Assistir à videoaula", hint: "1 vez, com atenção, na velocidade 1,0x." },
    { id: "linha", label: "Desvendar: estudar linha por linha", hint: "Compare cada frase com a tradução até entender o sentido. Leva uns 10–15 min." },
    { id: "texto_audio", label: "Praticar: ler e ouvir ao mesmo tempo", hint: "5 a 10 vezes, lendo mentalmente (não leia em voz alta). Basta o entendimento geral." },
    { id: "so_audio", label: "Dominar: escutar só o áudio", hint: "5 a 10 vezes, sem o texto, com atenção total." },
    { id: "playlist_add", label: "Adicionar o áudio à Playlist", hint: "Para revisar os textos anteriores." },
  ];

  const ANKI_STEP = {
    id: "anki_frases",
    label: "Adicionar as frases do texto no Anki",
    hint: "Fundação: as frases do texto vão para o Anki.",
  };

  const MODULE_NOTES = {
    15: "Módulo 15 (7 dias): NÃO precisa minerar. Faça juntos: 1 h de Mar por dia, revisar o Anki e assistir às aulas. Aqui as aulas explicam como fazer o Mar.",
    16: "A partir deste módulo a mineração volta e segue até o fim do curso.",
    22: "Aula “Os 4 níveis do listening” está neste módulo.",
  };

  // Metas por fase. m: modulos | frases (na fase) | frasesTotal | marH (na fase) | marHTotal | marDias (na fase)
  // ref: true = só referência (não entra no aviso de troca de fase)
  const GOALS = {
    1: [
      { m: "frases", t: 680, label: "Frases no Anki (~680)" },
    ],
    2: [
      { m: "frases", t: 500, label: "Frases mineradas na Mineração" },
      { m: "frasesTotal", t: 1000, label: "Frases acumuladas (~1000)" },
    ],
    3: [
      { m: "marH", t: 100, label: "Horas de Mar (~100)", unit: "h" },
      { m: "marDias", t: 100, label: "Dias de Mar (~100)" },
      { m: "frases", t: 1000, label: "Frases mineradas no Mar" },
      { m: "frasesTotal", t: 2000, label: "Frases acumuladas (~2000)" },
    ],
    4: [
      { m: "frases", t: 500, label: "Frases monolíngues mineradas" },
      { m: "frasesTotal", t: 2500, label: "Frases acumuladas (~2500)" },
      { m: "marH", t: 50, label: "Novas horas de Mar (~50)", unit: "h" },
      { m: "marHTotal", t: 150, label: "Horas de Mar acumuladas (~150)", unit: "h" },
    ],
    5: [
      { m: "marHTotal", t: 2000, label: "Horas de Mar (referência ~2000)", unit: "h", ref: true },
    ],
    6: [
      { m: "marHTotal", t: 2000, label: "Horas de Mar (referência ~2000)", unit: "h", ref: true },
    ],
  };

  window.CIMV = { PROFILES, KNOWN_LESSONS, LESSON_TITLES, STAGES, TEXT_STEPS, ANKI_STEP, MODULE_NOTES, GOALS, ANKI_TARGET: 10000, ANKI_MONO_TARGET: 7000, LAST_MODULE: 38 };
})();
