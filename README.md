# Escala Calendário

PWA estático para ler a foto de uma escala de trabalho e gerar um arquivo ICS. A foto é processada no navegador; a importação no calendário é feita pelo próprio celular.

## Rodar localmente

Abra esta pasta em um servidor estático (por exemplo, Live Server ou `npx serve`). Acesse o endereço local pelo navegador; módulos JavaScript e câmera precisam de `localhost` ou HTTPS.

## Ativar GitHub Pages

1. Abra **Settings → Pages** no repositório.
2. Em **Build and deployment**, escolha **Deploy from a branch**.
3. Selecione a branch `main` e a pasta `/(root)`, depois clique em **Save**.
4. Depois da publicação, o endereço será `https://danmaialemida.github.io/Escala-Calendario/`.

Veja `Docs/Brain-escala-calendario/` para arquitetura, regras, pendências e testes esperados. A foto de referência, que mostra nomes e horários de outras pessoas, fica fora do repositório público.
