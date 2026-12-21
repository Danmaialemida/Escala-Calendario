---
tipo: arquitetura
app: escala-calendario
tags: [escala-calendario, arquitetura]
---

# Arquitetura

Voltar: [[00-Index]]

## Stack

- HTML, CSS e JavaScript puro com módulos ES, sem build
- Tesseract.js para OCR
- ICS gerado à mão
- Service worker e manifest para instalar e usar offline

## Arquivos

- index.html: telas
- manifest.webmanifest e sw.js: PWA
- css/style.css: estilos
- js/app.js: navegação e estado
- js/storage.js: localStorage
- js/capture.js: câmera e galeria
- js/preprocess.js: cinza, contraste, binarização
- js/ocr.js: Tesseract, devolve palavras com posição
- js/grid.js: acha e limpa as células pelas linhas da tabela
- js/table.js: caminho principal, lê nomes e dias célula por célula
- js/shifts.js: escolhe o turno a partir de várias leituras
- js/parser.js: caminho alternativo, lê a página inteira
- js/normalize.js: texto da célula vira turno
- js/review.js: validação e resumo
- js/ics.js: gera e baixa o ICS

## Fluxo de telas

1. Início
2. Processando
3. Escolha do nome (só quando há mais de uma linha parecida)
4. Validação
5. Confirmação
6. Pronto

Detalhes de leitura em [[Parser-e-OCR]] e regras em [[Regras-de-negocio]].
