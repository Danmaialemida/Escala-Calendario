---
tipo: skills
app: escala-calendario
tags: [escala-calendario, skills]
---

# Skills

Voltar: [[00-Index]]

Receitas que o agente pode repetir.

## Rodar local

- Servidor estático na pasta (npx serve ou Live Server). Não abre por file://, por causa dos módulos ES e do service worker

## Atualizar o app já publicado

1. Mudar o código
2. Subir a versão do cache em sw.js
3. Commit e push
4. Esperar o GitHub Pages atualizar e recarregar no celular

## Depurar o OCR

1. Mostrar o canvas pré-processado para ver o que o Tesseract recebe
2. Logar as palavras com posição
3. Ver em qual coluna cada palavra caiu
4. Ajustar conforme [[Parser-e-OCR]]

## Registrar um bug

- Escrever em [[Bugs]] com o modelo da nota
