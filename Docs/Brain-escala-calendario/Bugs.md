---
tipo: bugs
app: escala-calendario
tags: [escala-calendario, bugs]
---

# Bugs

Voltar: [[00-Index]]

O agente deve ler esta nota antes de mexer no código e registrar aqui todo erro novo.

## Modelo de registro

- Data:
- Onde:
- Sintoma:
- Causa:
- Correção:
- Status: aberto ou resolvido

## Abertos

- 2026-12-19 | js/ocr.js e js/preprocess.js | foto de referência continua sem detectar cabeçalho após ajuste do parser | causa ainda não confirmada; modo de segmentação ou saída de caixas podem contribuir | executar duas leituras (imagem original e tratada) em modos diferentes, pedir TSV e mostrar diagnóstico local; pendente confirmar resultado da JPEG
- 2026-12-19 | js/ics.js | iPhone pode não reconhecer TZID America/Regina | incluir VTIMEZONE ou horário flutuante | aberto, não testado

## Resolvidos

- 2026-12-19 | js/parser.js | cabeçalhos visíveis podiam não ser reconhecidos se o OCR errasse um caractere ou omitisse SUN | tolerar um erro de caractere e aceitar uma sequência ordenada de pelo menos cinco dias | 3 regressões sintéticas passaram; confirmar OCR da JPEG no celular
- 2026-12-19 | sw.js | dispositivos com PWA instalado podiam manter arquivos antigos em cache após publicação | incrementar versão do cache do service worker para v6 para forçar atualização das novas rotinas de OCR | mudança publicada; confirmar atualização no celular
- 2026-12-19 | js/parser.js | ao encontrar vários cabeçalhos, o parser podia buscar o nome na seção errada | associar cada cabeçalho às linhas até o próximo quadro e procurar o nome em cada seção | correção implementada; aguarda confirmação no celular
- 2026-12-19 | js/parser.js | cabeçalhos de tabelas lado a lado eram agrupados pela altura | selecionar sequência horizontal e aceitar nomes completos dos dias em inglês | correção publicada; OCR real ainda precisa de confirmação

- 2026-12-19 | js/normalize.js | regra de tarde não ajustava inícios entre 1 e 5 nem virada para 00:30 | ajustar o início e normalizar a hora final para 24h | resolvido; 9 casos automatizados passaram
- 2026-12-19 | icons | icon-192.png e icon-512.png ainda não existiam | criar ícones locais para o PWA | resolvido
- 2026-12-19 | js/parser.js e js/app.js | seleção de nomes parecidos não existia e célula podia entrar no texto do nome | separar palavras de nomes e turnos, listar candidatas e lembrar fullName | resolvido; cenários sintéticos passaram, OCR real pendente

Veja [[Parser-e-OCR]] e [[Testes]].

