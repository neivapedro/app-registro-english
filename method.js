// Textos da aba "Método": o curso CIMV 5.0 e o Método Mairo Vergara.
(function () {
  const COURSE_INTRO = `<p>O <b>Curso de Inglês Mairo Vergara 5.0 (CIMV 5.0)</b> tem mais de 300 aulas e centenas de materiais de estudo, distribuídos em 6 etapas que levam o aluno do zero até a fluência. Cada etapa tem vários módulos.</p>`;

  // Texto completo de cada etapa (complementa os dados de content.js)
  const STAGE_TEXT = {
    1: `<p>Nesta etapa você construirá uma base de compreensão oral e vocabulário em inglês, assim como aprenderá os fundamentos do método “Vergara”, com foco na técnica do estudo de textos com áudio. Duração estimada de cerca de 2 meses; você a terminará com um vocabulário de aproximadamente <b>1.226 palavras únicas</b>.</p>`,
    2: `<p>Você continuará expandindo a sua base de compreensão oral e vocabulário em inglês, e aprenderá e começará a usar a técnica da mineração de frases, que permite expandir o vocabulário de forma altamente eficiente. Duração estimada de cerca de 2 meses; você a terminará com aproximadamente <b>2.416 palavras únicas</b>.</p>`,
    3: `<p>Após adquirir uma boa base de inglês e do método, você estará preparado para a etapa mais importante do curso: o <b>MAR</b>! O MAR é uma técnica de estudos muito simples, que visa treinar a sua compreensão oral (entender o inglês falado) em alto nível. É aqui que você começa a aprender o inglês de verdade, o mesmo usado em filmes, seriados e conversas entre nativos. Para “sobreviver” nesta etapa, é essencial ter feito as anteriores com dedicação. Duração estimada de cerca de 3,5 meses; você a terminará com aproximadamente <b>3.500 palavras únicas</b>.</p>`,
    4: `<p>O foco é migrar aos poucos dos estudos bilíngues (português e inglês) para os estudos monolíngues (100% em inglês), com dicionários inglês-inglês, aulas de pronúncia e tópicos gramaticais mais avançados. A transição é essencial para quem deseja a fluência, mas precisa ser feita com calma e da maneira correta. Duração estimada de cerca de 3,5 meses; você a terminará com aproximadamente <b>4.500 palavras únicas</b>.</p>`,
    5: `<p>É nesta etapa que você atingirá a fluência. Todos os estudos passam a ser 100% em inglês, e alcançar a fluência será questão de tempo e regularidade, pois você já terá a base necessária (mais de 4.500 palavras únicas, ótimas noções de gramática e capacidade de estudar com materiais 100% em inglês). Não tem duração definida: pode levar <b>1 ano</b> se você for muito dedicado, <b>2–3 anos</b> num ritmo médio, ou <b>5 anos ou mais</b> num ritmo lento. Em determinado momento você entenderá tão bem o inglês falado que isso naturalmente lhe dará a capacidade de se comunicar. Essa combinação de alto nível de entendimento com boa comunicação é o que chamamos de fluência.</p>`,
  };

  const STAGE6 = `<p><b>Etapa 6 – Aperfeiçoamento da fala e da escrita.</b> Técnicas para aperfeiçoar e polir a fala e a escrita, com práticas direcionadas de conversação e produção escrita. O material do curso a chama de opcional, porque a fluência é alcançada na etapa anterior. Permite direcionar os estudos para fins específicos, como escrever muito bem em inglês, aperfeiçoar a pronúncia ou expandir o vocabulário.</p>
<p>No curso, esta etapa é a pasta <b>“06 - Final”</b>, com 7 aulas sobre os <b>Output Practice Decks</b> (#001 a #008, 589 frases) e os <b>Decks Temáticos</b> no Anki. A rotina segue com 1 h de Mar e 10 frases monolíngues por dia, mais a revisão dos Output Decks e o treino de escrita e fala.</p>`;
  STAGE_TEXT[6] = STAGE6;

  const METHOD = [
    {
      id: "desvendar", icon: "🔍", title: "1º Desvendar",
      summary: "Faça um meticuloso estudo linha a linha do texto (ignore o áudio por enquanto). O objetivo é entender praticamente todas as palavras, frases e estruturas usadas no texto. Ao concluir, você deve ser capaz de ler e entender praticamente todo o texto.",
      html: `
<p>Inicialmente ignore o áudio e foque somente no texto. Faça então um meticuloso estudo linha a linha do texto. Sua missão nesta etapa é aprender e entender da forma mais clara possível todas as palavras, expressões e estruturas do texto: agora é a hora de você “decifrar” o que o texto quer dizer. Para isso, você pode usar diversos recursos, como uma tradução já pronta para o texto, dicionários online ou até mesmo um professor de inglês que possa te ajudar no processo. O importante é combinar todos os recursos que tem à sua disposição para que, ao concluir o estudo, aquele texto que era praticamente incompreensível se torne quase totalmente compreensível através da leitura.</p>
<p>Conforme for desvendando o texto, você começará a notar que algumas palavras e estruturas se repetem, ou seja, após estudá-las uma vez, não será necessário estudá-las novamente, o que tornará o estudo gradativamente mais fácil, principalmente quando você migrar para outros textos.</p>
<p>Quanto à tradução do texto (caso você tenha uma disponível), lembre-se de que você deve usá-la apenas como uma ferramenta auxiliar para entender o sentido das palavras e frases do texto. Não se apegue muito a ela: foque sempre no sentido do texto em inglês, e não na tradução. Isso pode ser difícil no começo, mas basta entender que a tradução é somente uma forma de escrever em português o que o texto quer dizer em inglês. Cada frase do texto tem um único sentido, porém esse sentido pode ser escrito em português (traduzido) de formas diferentes.</p>
<p><b>Assim: foque em entender o sentido do texto, e não em decorar a tradução ou em aprender a traduzir.</b> A tradução é uma mera ferramenta que lhe ajudará a entender o sentido do texto.</p>
<p>Outra forma fácil de entender isso é tratar a tradução como um <b>“super dicionário”</b>: tudo que você precisaria procurar no dicionário já está “procurado” na tradução. Quando você usa um dicionário, você não foca em aprender o que está no dicionário, mas usa o dicionário para aprender palavras, frases e textos. É exatamente isso que você fará com o texto!</p>`,
    },
    {
      id: "praticar", icon: "🎧", title: "2º Praticar o texto",
      summary: "Leia e escute o texto ao mesmo tempo dezenas ou mesmo centenas de vezes, até conseguir fazer isso entendendo no mínimo 80% do texto. Ignore os 10–20% mais difíceis e foque no que você entende. Gaste alguns dias nessa atividade, em sessões curtas (15–30 minutos).",
      html: `
<p>Uma vez que você aprendeu as palavras e estruturas do texto, chegou a hora de praticar. A prática é feita através da <b>leitura do texto + escuta do áudio ao mesmo tempo</b>. Usando somente o texto em inglês (não olhe a tradução) e o áudio, leia o texto enquanto escuta o áudio várias e várias vezes (não tenha medo de fazer isso dezenas ou até centenas de vezes, se necessário). Seu objetivo agora é fazer este conteúdo “grudar na sua cabeça” através da repetição.</p>
<p>Quase sempre, principalmente quando se é iniciante, você encontrará palavras ou estruturas que, por mais que estude, simplesmente não fazem sentido naquele momento. É muito comum entender em torno de 80–90% do texto e sobrar uns 10–20% que você não consegue entender de jeito nenhum. <b>Simplesmente ignore essas partes e foque naquilo que você consegue entender.</b> Com 80–90% de entendimento você já consegue praticar a leitura + escuta sem grandes problemas. Não fique “batendo a cabeça na parede” tentando entender o restante.</p>
<p>Algumas coisas meio “chatas” podem acontecer, como não conseguir acompanhar a leitura junto com o áudio ou ficar traduzindo mentalmente tudo o que lê ou escuta. Isso é normal e faz parte do processo, principalmente para quem nunca estudou inglês. Com tempo e prática, essas dificuldades tendem a diminuir.</p>
<p>Conforme você pratica a leitura + escuta dezenas (ou centenas) de vezes, aos poucos tudo começa a fazer mais sentido, a voz do narrador já não parece tão rápida e as traduções mentais diminuem (embora não totalmente). Alguns sinais de que o método está funcionando: lembrar mentalmente da voz, do ritmo e da entonação do narrador, e até conseguir imitar algumas frases do texto. Isso demonstra o poder do <b>“input”</b>: focar em absorver o inglês antes de falar.</p>
<p>Depois de estudar e praticar, você estará <b>familiarizado</b> com o tema e com praticamente todas as palavras e estruturas usadas. De certo modo você não aprende inglês, você se familiariza com ele, se acostuma com ele — da mesma forma que está acostumado com “My name is…” ou “The book is on the table.”. O tempo para se acostumar varia de pessoa para pessoa (conhecimento prévio, dedicação, tamanho do texto e o quanto você aceita o inglês como ele é, focando no sentido e não em todas as regras). Algumas pessoas ficam 2 dias desvendando e praticando o texto, outras 3, 4, uma semana ou mais.</p>
<p><b>A pressa é sua inimiga. Preze pela qualidade, e não pela velocidade.</b> Quando a leitura + escuta estiver bem fácil, é hora da última parte: Dominar.</p>`,
    },
    {
      id: "dominar", icon: "🏆", title: "3º Dominar (ouvir, ouvir e ouvir…)",
      summary: "Escute somente o áudio (sem texto) dezenas ou centenas de vezes, até entender no mínimo 80%. Faça ao longo de vários dias, em sessões curtas (15–30 minutos no máximo), uma ou duas vezes por dia. Ao atingir 80% de entendimento só do áudio, o texto está concluído e você parte para um novo.",
      html: `
<p>Esta é sem dúvida a parte mais recompensadora: é nela que você tem aquela sensação boa de ouvir algo totalmente em inglês e realmente entender. Nesta fase, tudo que você tem que fazer é <b>ouvir somente o áudio</b> (sem o texto ou a tradução!) dezenas ou mesmo centenas de vezes. Talvez no começo seja difícil entender sem o texto, mas é questão de prática: depois de alguns dias você estará entendendo um áudio totalmente em inglês. Dois pontos são muito importantes:</p>
<h4>Treine em sessões curtas</h4>
<p>Não fique estudando um áudio de 2 minutos durante uma ou duas horas seguidas. É bem mais eficiente dividir em intervalos menores, por exemplo, uma sessão de 15 minutos pela manhã e uma à tarde, durante alguns dias.</p>
<h4>Otimize seu tempo</h4>
<p>Não fique escutando o áudio na frente do computador. Use o <b>“tempo morto”</b>: os momentos do dia em que você faz outras atividades mecânicas — no ônibus, nas tarefas domésticas, caminhando ou pedalando. Mesmo assim, certifique-se de que está de fato prestando atenção no áudio: se estiver lavando a louça, o foco deve estar no áudio e a louça no “automático”. Se deixar o áudio tocando e focar na atividade, o treino não será efetivo.</p>
<p>Depois de alguns dias, o áudio estará bem claro em sua mente — pode até parecer que o narrador fala “mais devagar”. Uma vez que você dominar bem o áudio, entendendo cerca de 80–90%, considere o estudo deste texto concluído e parta para o próximo, repetindo todo o processo.</p>
<p>Uma dica: crie uma pasta no celular (no curso, a <b>Playlist</b>) com todos os áudios estudados e, sempre que possível, mesmo estudando um texto novo, escute os anteriores. Isso reforça o que você já estudou e funciona como um sistema de repetição espaçada.</p>`,
    },
    {
      id: "srs", icon: "🧠", title: "Sistemas de Repetição Espaçada (Anki)",
      summary: "Revise em intervalos de tempo o que já estudou: mais o que é difícil, menos o que é fácil. Use para FRASES, não palavras soltas. O programa recomendado é o Anki.",
      html: `
<p>Se existe uma coisa capaz de turbinar seus estudos, principalmente para acumular vocabulário e estruturas, é o <b>Sistema de Repetição Espaçada</b> ou SRS (Spaced Repetition System). É uma técnica para revisar conteúdos que você já estudou em períodos intervalados, de modo que você estude mais aquilo que tem dificuldade para lembrar e menos aquilo que lembra com facilidade. Aos poucos, a informação passa da memória de curto prazo para a memória de longo prazo.</p>
<p><b>Não use a repetição espaçada para aprender palavras isoladas, mas sim frases.</b> Assim você absorve centenas de frases de forma simples e efetiva e, “de bônus”, absorve todas as palavras dessas frases e a gramática intrínseca em cada uma delas.</p>
<p>Existem programas que tornam a técnica bem mais fácil. O recomendado é o <b>Anki</b>, gratuito no PC, na Web e no Android (a versão para iPhone é paga, mas dá para usar a versão Web no iPhone gratuitamente).</p>`,
    },
    {
      id: "mining", icon: "⛏️", title: "A técnica do Sentence Mining",
      summary: "Coletar (“garimpar”) frases de materiais em inglês e adicioná-las ao Anki. Textos com áudio + SRS + Sentence Mining são o coração do Método Mairo Vergara.",
      html: `
<p>A <b>Mineração de Sentenças</b> consiste em coletar ou “garimpar” frases e estruturas de materiais em inglês e adicioná-las ao seu SRS. A coleta pode ser feita de várias formas:</p>
<ol>
<li><b>Busca e coleta:</b> você decide estudar uma palavra ou estrutura, procura frases de exemplo com ela na internet e as adiciona ao SRS.</li>
<li><b>Extração:</b> você propositalmente “minera” um material em inglês (textos, artigos, livros, materiais didáticos) para extrair frases e adicioná-las ao SRS.</li>
<li><b>Inclusão:</b> você adiciona frases ao SRS à medida que as encontra nos seus estudos, sem necessariamente procurar por elas.</li>
</ol>
<p>A recomendação é extrair as frases e estruturas diretamente dos textos com áudio que você estuda. Sempre que encontrar uma palavra ou estrutura desconhecida, depois de estudá-la, adicione-a ao SRS — ou procure mais frases que usem essa palavra e adicione-as.</p>
<p>A mineração é a técnica que você usa para “rechear” o seu SRS. O objetivo é acelerar a absorção de palavras e estruturas, principalmente as que não se repetem muito em textos e áudios.</p>
<p><b>A combinação de textos com áudio, SRS e Sentence Mining é o coração do Método Mairo Vergara</b> e, aplicada corretamente, resulta em um nível de aprendizado altíssimo, em qualidade e em quantidade.</p>`,
    },
    {
      id: "bidirecional", icon: "↔️", title: "Tradução bidirecional",
      summary: "Atividade extra, só com textos que você já estudou e domina: traduza do inglês para o português e compare; depois (com pelo menos 1 dia de intervalo) do português para o inglês e compare. Acertar 40–60% na volta é normal.",
      html: `
<p>A tradução bidirecional é uma atividade extra para aprimorar seu domínio das estruturas do idioma e, ao mesmo tempo, praticar a escrita. Ela complementa o estudo de textos com áudio: use um texto pequeno que <b>já estudou e treinou</b>. Se aplicar em um texto que não domina, você estará apenas aprendendo a traduzir, o que não é o objetivo. A ideia é forçar você a prestar atenção em estruturas que normalmente passam despercebidas só com leitura e escuta.</p>
<ol>
<li><b>Do inglês para o português:</b> traduza o texto (que você já domina) para o português e compare com a tradução original, verificando onde errou e corrigindo. Faça isso uma única vez e volte ao treino do texto por mais um ou dois dias.</li>
<li><b>Do português para o inglês:</b> olhando o texto em português, traduza-o para o inglês e compare com o original. Você terá bem mais dificuldade e cometerá vários erros — acertar entre 40% e 60% é totalmente normal. Corrija os erros e reescreva todo o texto em inglês. Também uma única vez; nos dias seguintes, volte ao treino do texto.</li>
</ol>
<p><b>Resultados esperados:</b> aplicando em textos que já domina, e com pelo menos um dia de intervalo entre a parte 1 e a parte 2, o texto fica mais claro na sua mente, você ganha domínio de palavras e estruturas em que não prestava atenção e ainda pratica a escrita.</p>`,
    },
    {
      id: "shadowing", icon: "🗣️", title: "A prática do Shadowing",
      summary: "Imitar o narrador: ler e ouvir; falar junto com o áudio lendo; falar junto sem ler; e por fim falar sozinho, com o mesmo ritmo, entonação e pronúncia.",
      html: `
<p>Técnica muito útil que treina ainda mais o listening, faz você prestar atenção aos mínimos detalhes da pronúncia e resolve um grande problema de muitos estudantes: a prática da fala. <i>Shadow</i> significa sombra, e <i>shadowing</i> é imitar o narrador do texto de uma forma bem específica:</p>
<ol>
<li><b>Um texto com áudio:</b> de preferência pequeno e que você já tenha estudado e domine bem.</li>
<li><b>Ler e ouvir:</b> leia e ouça o texto algumas vezes, prestando muita atenção na entonação e na pronúncia do narrador.</li>
<li><b>Falar junto com o áudio:</b> coloque o áudio para tocar e, junto com o narrador, leia o texto imitando o ritmo e a entonação dele. É estranho no começo. Depois de várias vezes, você praticamente decora o texto.</li>
<li><b>Falar sem ler:</b> agora sem o texto, fale junto com o narrador, imitando entonação, ritmo e pronúncia, na mesma velocidade. Faça isso várias e várias vezes.</li>
<li><b>Falar sozinho:</b> fale o texto em voz alta, sem ler e sem escutar, na mesma velocidade, entonação, ritmo e pronúncia do narrador.</li>
</ol>
<p>Com o shadowing você pratica a escuta e a fala diversas vezes e repete as mesmas estruturas, ganhando autonomia e confiança para falar sem precisar de um parceiro de conversação. Juntando todas as técnicas, você trabalha as 4 habilidades: leitura, escuta, escrita e fala.</p>`,
    },
    {
      id: "ciclo", icon: "🔁", title: "Exemplo de ciclo de estudo",
      summary: "1) Estudo do texto → 2) Ler e ouvir → 3) Ouvir → 4) Tradução bidirecional (opcional) → 5) Shadowing (opcional) → 6) Repita com outro texto.",
      html: `
<ol>
<li><b>Estudo de textos com áudio:</b> aprenda as palavras e expressões do texto com o auxílio de traduções prontas e dicionários. Leve o tempo que precisar para se acostumar bem com o texto; leia dezenas de vezes se for preciso. Adicione as frases mais complexas e mais importantes ao Anki.</li>
<li><b>Ler e ouvir:</b> depois de se familiarizar com o texto e conseguir ler entendendo praticamente tudo, leia e ouça o áudio ao mesmo tempo, até sentir que já entende o áudio sem a ajuda do texto.</li>
<li><b>Ouvir:</b> ouça o áudio sempre que puder, usando seus “tempos mortos” (lavando louça, no ônibus, caminhando, pedalando, na academia…).</li>
<li><b>Tradução bidirecional (opcional):</b> para aumentar ainda mais a absorção do texto e praticar a escrita.</li>
<li><b>Shadowing (opcional):</b> para fixar ainda mais o texto e praticar a fala.</li>
<li><b>Repita o ciclo:</b> com outros textos. Cada texto “estudado e treinado” é uma quantidade de inglês que entrou na sua cabeça, e cada um coloca você mais perto da fluência. Continue com dedicação e disciplina: a fluência será mera consequência.</li>
</ol>`,
    },
  ];

  // Fundamentos do tutorial "Como aprender inglês sozinho" (Mairo Vergara)
  const BASES = [
    {
      id: "premissa", icon: "💪", title: "A premissa mais importante",
      summary: "Qualquer pessoa é 100% capaz de aprender inglês, desde que saiba fazer isso da maneira certa. Os dois fatores decisivos são o método e a motivação.",
      html: `
<p><b>“Qualquer pessoa é 100% capaz de aprender inglês desde que saiba fazer isso da maneira certa.”</b> Se você entender bem essa frase, nunca mais terá problemas com o aprendizado do inglês.</p>
<p>Aprender inglês não é questão de dom ou de “jeito pra coisa”: é uma habilidade adquirida, que qualquer pessoa pode desenvolver a qualquer momento. Existem dois fatores decisivos: <b>a metodologia usada</b> e <b>a motivação</b>, o combustível para qualquer coisa na vida.</p>
<p>Se você já tentou várias vezes e achou que nada funcionava, provavelmente o problema era o método, não você. Seguindo uma metodologia simples e eficiente, é inevitável aprender, porque todos nós nascemos com essa capacidade.</p>`,
    },
    {
      id: "idioma", icon: "🚗", title: "Estude o idioma, não sobre o idioma",
      summary: "Gramática é a documentação da língua, não o caminho para aprendê-la. Assim como se aprende a dirigir dirigindo, aprende-se inglês usando o inglês.",
      html: `
<p>A maioria das escolas ensina as regras do idioma (a gramática) como base para aprender a língua. Isso é estudar <b>sobre</b> o idioma, e não estudar <b>o</b> idioma, e por isso costuma dar pouco resultado. Os grandes poliglotas não aprendem assim.</p>
<p>As regras gramaticais apenas documentam algo que já existe: a língua sempre foi aprendida por milhões de pessoas independentemente da gramática. Existem até línguas sem escrita, aprendidas sem regra nenhuma documentada.</p>
<p><b>Da mesma forma que você aprende a dirigir dirigindo, e não estudando mecânica e física, você aprende inglês usando o idioma, e não estudando as regras e os porquês.</b></p>
<p>Isso não é ser “anti-gramática”: ela é aprendida aos poucos, de forma natural, e em níveis avançados um estudo de gramática pode refinar ainda mais o seu inglês. No começo, deixe a gramática como complemento.</p>
<p>Aprender inglês é <b>simples</b>, mas não é fácil: exige dedicação, disciplina e tempo. “Ninguém falou que ia ser fácil, apenas que ia valer a pena.”</p>`,
    },
    {
      id: "input", icon: "📥", title: "Input: a alma do aprendizado",
      summary: "Input é tudo o que você lê, ouve e assiste no idioma. Aprendemos um idioma quando entendemos mensagens nele: o input deve ser sempre a prioridade.",
      html: `
<p><b>Input</b> (“entrada”) é toda forma de absorver o idioma: ler, ouvir, assistir e seus derivados. A habilidade mais importante para se comunicar é <b>entender mensagens</b> no idioma. O professor Stephen Krashen, referência acadêmica do método, defende que aprendemos um idioma quando entendemos mensagens nele.</p>
<p>É absorvendo centenas e milhares de mensagens que você aprende os padrões da língua, adquire vocabulário em contexto, absorve a gramática naturalmente e, acima de tudo, desenvolve a capacidade de <b>entender o inglês falado</b>.</p>
<p>Sem input suficiente, o aluno costuma:</p>
<ol>
<li>Falar e escrever algumas coisas, mas não entender os nativos;</li>
<li>Não conseguir manter uma conversa;</li>
<li>Travar ao montar frases, pensando nas regras;</li>
<li>Ficar preso no básico ou intermediário, inventando estruturas que não existem.</li>
</ol>
<p><b>Resumo:</b> pelo input você leva o inglês para dentro do cérebro, para depois externalizá-lo (falar e escrever). Mesmo depois de conseguir conversar, o volume de input deve ser sempre muito maior que o de output.</p>`,
    },
    {
      id: "vantagens", icon: "🎯", title: "Por que estudar textos com áudio",
      summary: "É o coração do método, principalmente nos primeiros 6 a 12 meses: ensina palavras em contexto, gramática sem esforço, escrita, pronúncia e compreensão oral de uma vez.",
      html: `
<p>O estudo de textos com áudio transforma um conteúdo que você não entende em um conteúdo quase totalmente compreensível (de 70% a 95%). É a técnica que você precisa praticar dia após dia, principalmente nos primeiros seis meses a um ano.</p>
<ol>
<li><b>Palavras novas em contexto:</b> muito mais fácil de aprender do que palavras soltas. Mais avançado, você pode direcionar os textos para a sua área (por exemplo, tecnologia ou engenharia).</li>
<li><b>Como as palavras se comportam:</b> evita traduções literais. Quem aprende por regras diria “Peter is with my car today”; quem absorve textos aprende o natural: <b>“Peter has my car today.”</b></li>
<li><b>Gramática sem esforço:</b> não “brigue com o idioma”. Viu “I’m going to school”? Aprenda a frase como ela é. As mesmas estruturas voltam em outros textos, numa bola de neve de aprendizado.</li>
<li><b>Escrita:</b> de tanto ler, ouvir e repetir, você internaliza as estruturas, e isso aparece quando você escreve.</li>
<li><b>Pronúncia:</b> ouvindo dezenas de vezes, você absorve a pronúncia e o ritmo, e passa a “ouvir a voz do narrador” na mente.</li>
<li><b>Entender o idioma falado:</b> ouvir algo que você não entende é ouvir barulho. Os textos com áudio constroem a base para, em 6 meses a 1 ano, entender vídeos, séries e podcasts em inglês.</li>
</ol>
<p>Entre um aplicativo que treina partes do idioma e o estudo de textos com áudio, prefira sempre os textos com áudio.</p>`,
    },
    {
      id: "organizar", icon: "🗓️", title: "Como organizar e quanto estudar por dia",
      summary: "Qualquer plano é melhor que nenhum. 10 minutos por dia já garantem progresso; use o “tempo morto”. Textos com áudio são sempre a prioridade.",
      html: `
<p>O tempo de estudo por dia depende da rotina de cada um. O importante é <b>ter uma rotina</b>: “qualquer plano é melhor que nenhum plano”. O progresso é proporcional ao tempo investido, mas <b>se você só tem 10 minutos por dia, isso é melhor que nada e garante o seu progresso.</b></p>
<p>Aproveite o <b>“tempo morto”</b>: lavar a louça, fazer exercício, caminhar, dirigir, ônibus… Esses momentos podem somar 10, 20 ou 30 minutos de estudo por dia (aqui no app, é a hora da Playlist e do Mar).</p>
<p>O coração dos estudos é o <b>estudo de textos com áudio</b>. Anki, Sentence Mining, tradução bidirecional e shadowing complementam, mas nunca devem substituir os textos com áudio ou ter prioridade sobre eles.</p>`,
    },
    {
      id: "motivacao", icon: "🔥", title: "Motivação e o platô",
      summary: "Sentir que parou de evoluir (o platô) é normal e falso. Compare-se com você mesmo de 3 meses atrás, nunca com outra pessoa.",
      html: `
<p>A motivação é o combustível. Você pode ter o melhor método do mundo, mas o sucesso depende de você: comprometimento, paciência e um passo de cada vez.</p>
<p><b>Pense:</b> se você começar agora, como estará o seu inglês daqui a 2 anos? Começando ou não, os 2 anos vão passar, e o resultado pode ser frustração ou vitória.</p>
<p>O <b>platô</b> é a fase em que você sente que não está aprendendo. Ele é normal, pode acontecer várias vezes e a sensação é falsa: estudando com regularidade e com um método eficiente, você está sempre melhorando. Quando ele vier, aumente a motivação, a disciplina e, se puder, a carga de estudos.</p>
<p><b>Compare-se com você mesmo:</b> há três meses você sabia tanto inglês quanto hoje? Nunca se compare com outra pessoa, pois você não conhece a realidade dela. Na aba Progresso, o quadro <b>“Você hoje × há 3 meses”</b> faz essa comparação para você.</p>
<p>“O que separa um perdedor de um campeão são suas atitudes com relação aos obstáculos.”</p>`,
    },
  ];

  // Orientações da central de ajuda do curso que não aparecem nos passos
  const TIPS = [
    ["🗣️", "Escolha um narrador (americano, britânico ou australiano) e fique com ele."],
    ["🤫", "Não leia em voz alta nas etapas iniciais: isso atrapalha a pronúncia."],
    ["⏩", "Videoaula em 1,0x; 1,5x só se a aula estiver tranquila."],
    ["📅", "Estude 1 parte do texto por dia (no máximo 2). Não estude o texto inteiro de uma vez."],
    ["🔁", "Não precisa reestudar textos antigos: o Anki e a Playlist fazem a revisão."],
    ["🎬", "YouTube → Filtros → Legendas: prefira legenda manual à gerada automaticamente."],
    ["📖", "Leitura pode contar no Mar, mas nunca mais que a escuta."],
    ["🚫", "Conversar com nativos e conteúdo em português não contam como Mar. Não repita o mesmo episódio."],
  ];

  window.METHOD = { COURSE_INTRO, STAGE_TEXT, STAGE6, METHOD, BASES, TIPS };
})();
