# Diário Vergara 5.0

PWA para acompanhar o estudo de inglês pelo **Curso Mairo Vergara 5.0 (CIMV 5.0)**.
Uso individual para duas pessoas (Pedro Neiva e Karoline Alcantara): cada um tem o próprio
progresso, marcado com simples checks.

## O que o app faz
- **Hoje**: etapa/módulo atuais, onde você parou, a **lista de aulas do módulo** (toque, arraste a
  linha para a direita ou deslize sobre as bolinhas para marcar várias) e a rotina diária (Anki,
  Playlist, Mar em minutos, frases mineradas). Nas etapas 1 e 2, cada aula tem 7 passos e só fica verde com todos feitos
  (áudio → vídeo → linha a linha → texto+áudio → só áudio → Playlist → Anki). Ao marcar todas as
  aulas, deslize para concluir o módulo.
  O curso tem 314 aulas (95/65/69/41/14/30 por etapa); a divisão por módulo não é pública, então
  o app começa com uma estimativa e você cola os títulos reais em *Editar aulas*.
- **Playlist**: os áudios das aulas tocados direto de uma pasta do Google Drive (compartilhada por link
  e lida com uma chave de API do Google, sem cartão). A "Playlist do dia" toca tudo o que foi subido,
  do 1º áudio da 1ª aula até o último, com filtro (tudo, últimas aulas, um módulo, de… até…) e
  "continuar de onde parei"; ao terminar, "Ouvir a Playlist" é marcado na rotina. Configuração em Ajustes → Playlist.
- **Shadowing**: vídeos do YouTube tocados dentro do app (player do próprio YouTube), com contagem de
  tempo, etapas Input → Shadowing → Output e medalhas próprias. Os links são adicionados em
  Ajustes → Vídeos de shadowing e valem para os dois perfis (documento `shared/app` no Firestore).
- **Método**: o curso em 6 fases (Fundação, Mineração, Mar, Transição, Monolíngue, Escrita e Fala) e o texto completo do
  Método Mairo Vergara, com os Fundamentos do tutorial "Como aprender inglês sozinho" (premissa, estude o
  idioma e não sobre ele, input, por que textos com áudio, organização da rotina, motivação e platô) e as técnicas (Desvendar, Praticar, Dominar, Anki, Sentence Mining, tradução bidirecional, shadowing).
- **Progresso**: metas oficiais de cada etapa (frases no Anki, horas e dias de Mar...) e o quadro
  "Você hoje × há 3 meses" (contra o platô, como pede o tutorial do método).
- **Histórico**: calendário e lista dos dias estudados (dá para corrigir dias anteriores).
- **Ajustes**: corrigir o módulo atual, exportar/importar backup, sair.

Estrutura (fonte: central de ajuda oficial): Etapa 1 Fundação (mód. 1–9), 2 Mineração (10–14),
3 Mar (15–26), 4 Transição Monolíngue (27–34), 5 Monolíngue (35–37), 6 Escrita e Fala (módulo 38, 7 aulas).

## Rodar localmente
```bash
python3 -m http.server 8080   # depois abra http://localhost:8080
```
Sem Firebase configurado, o app roda em **modo local** (dados só no aparelho).

## Ligar a nuvem (Firebase) — para sincronizar entre aparelhos
1. Em https://console.firebase.google.com crie um projeto.
2. **Authentication → Método de login → E-mail/senha** → ativar.
3. **Firestore Database → Criar banco** (modo produção) e, em **Regras**, cole o conteúdo de `firestore.rules`.
4. **Configurações do projeto → Seus apps → Web** → copie o `firebaseConfig` para `firebase-config.js`.
5. **Authentication → Configurações → Domínios autorizados**: adicione `SEU-USUARIO.github.io`.
6. Cada pessoa abre o app, toca em *Criar conta*, e escolhe seu nome no primeiro acesso.
   Depois que as duas contas existirem, desative novos cadastros
   (Authentication → Configurações → Ações do usuário → desmarcar "Habilitar criação (cadastro)").

## Publicar no GitHub Pages
Repositório → **Settings → Pages** → Source: a branch desejada, pasta `/ (root)`.
O link `https://SEU-USUARIO.github.io/app-registro-english/` pode ser aberto no celular e
instalado: Android (Chrome) *menu → Instalar app*; iPhone (Safari) *Compartilhar → Adicionar à Tela de Início*.

Ao alterar arquivos do app, aumente `VERSION` em `sw.js` para os aparelhos atualizarem.
