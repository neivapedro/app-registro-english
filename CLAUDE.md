# Instruções para o Claude

## Como falar com o usuário
- Responder sempre em português do Brasil.
- **SEMPRE** que o usuário precisar fazer algo (configurar, clicar, colar, publicar), mandar
  **passo a passo numerado, autoexplicativo, com links clicáveis** direto para a tela certa
  (ex.: console do Firebase, Google Cloud, Google Drive, o próprio app). Um passo = uma ação.
  Dizer o que ele deve ver na tela para confirmar que deu certo.
- Não pedir permissão para acessar a web nem para resolver problemas: resolver direto.
- Antes de entregar qualquer mudança no app, testar tudo (Playwright) e entregar sem bugs.

## Projeto
- PWA "Diário Vergara 5.0" (HTML/CSS/JS puro, sem build), publicado no GitHub Pages:
  https://neivapedro.github.io/app-registro-english/
- Firebase: projeto `vergara-diario` (Auth e-mail/senha + Firestore `users/{uid}` e `shared/app`).
- Ao publicar, aumentar `VERSION` em `sw.js`.
