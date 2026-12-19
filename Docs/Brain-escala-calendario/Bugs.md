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

- nenhum
- 2026-12-19 | js/ics.js | iPhone pode não reconhecer TZID America/Regina | incluir VTIMEZONE ou horário flutuante | aberto, não testado
- 2026-12-19 | js/parser.js | pega a primeira linha que bate com o nome; com Daniel e Daniel M pode pegar a errada | implementar tela de escolha (passo 3b do guia) | aberto

## Resolvidos

- 2026-12-19 | js/normalize.js | regra de tarde não ajustava inícios entre 1 e 5 nem virada para 00:30 | ajustar o início e normalizar a hora final para 24h | resolvido; 9 casos automatizados passaram
- 2026-12-19 | icons | icon-192.png e icon-512.png ainda não existiam | criar ícones locais para o PWA | resolvido
- 2026-12-19 | js/parser.js e js/app.js | seleção de nomes parecidos não existia e célula podia entrar no texto do nome | separar palavras de nomes e turnos, listar candidatas e lembrar fullName | resolvido; cenários sintéticos passaram, OCR real pendente

Veja [[Parser-e-OCR]] e [[Testes]].
