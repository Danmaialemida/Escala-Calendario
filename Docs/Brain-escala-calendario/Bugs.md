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

- 2026-12-21 | js/shifts.js | parte dos horários à mão ainda sai errada, sobretudo com 4, 8, 1 e 11 (na foto original, 11 das 91 células) | Tesseract é fraco com letra de mão | aberto; o app marca como incerto e mostra o recorte da foto
- 2026-12-21 | js/table.js | datas à mão acima do cabeçalho não são lidas | o "2" com laço não é reconhecido | contornado: o usuário informa o domingo e o app preenche os outros dias
- 2026-12-21 | js/grid.js | foto inclinada 4 graus: só 2 dos 13 nomes encontrados | as células vizinhas deixam de se alinhar | aberto; com 2 graus funciona, com mais incertezas. Ideia: endireitar a imagem antes
- 2026-12-19 | js/ics.js | iPhone pode não reconhecer TZID America/Regina | incluir VTIMEZONE ou horário flutuante | aberto, não testado

## Resolvidos

- 2026-12-21 | js/parser.js (findNameBands) | "Não achei um cabeçalho acima da linha de Daniel" na foto real | rabiscos na mesma altura eram unidos ao nome; agora o nome é separado por distância horizontal | confirmado com a foto real no Edge do computador
- 2026-12-21 | js/app.js, novos js/grid.js, js/table.js e js/shifts.js | horários errados na foto real | os recortes pegavam várias linhas e cortavam dígitos; agora as células vêm das linhas impressas da tabela | Daniel 7 de 7 dias corretos na foto real; celular pendente
- 2026-12-21 | js/app.js e js/normalize.js | célula sem leitura virava OFF sem aviso | mergeCellReading usa a leitura da página inteira e marca incerto; divergência de tipo entre as duas leituras também marca | casos sintéticos passaram
- 2026-12-21 | js/app.js e js/parser.js | reler a célula descartava o aviso de data não lida ou coluna estimada | layoutUncertain preserva o aviso | caso sintético passou
- 2026-12-21 | js/app.js | VAC não podia ser lido na célula, só números e traço eram aceitos | incluir as letras de VAC | texto VAC passou na normalização; falta testar com VAC em foto real
- 2026-12-21 | sw.js | código novo ainda usava o cache v6 | versão v7 | publicado em `main`; confirmar atualização no celular

- 2026-12-19 | js/parser.js | cabeçalhos visíveis podiam não ser reconhecidos se o OCR errasse um caractere ou omitisse SUN | tolerar um erro de caractere e aceitar uma sequência ordenada de pelo menos cinco dias | 3 regressões sintéticas passaram; confirmar OCR da JPEG no celular
- 2026-12-19 | sw.js | dispositivos com PWA instalado podiam manter arquivos antigos em cache após publicação | incrementar versão do cache do service worker para v6 para forçar atualização das novas rotinas de OCR | mudança publicada; confirmar atualização no celular
- 2026-12-19 | js/parser.js | ao encontrar vários cabeçalhos, o parser podia buscar o nome na seção errada | associar cada cabeçalho às linhas até o próximo quadro e procurar o nome em cada seção | correção implementada; aguarda confirmação no celular
- 2026-12-19 | js/parser.js | cabeçalhos de tabelas lado a lado eram agrupados pela altura | selecionar sequência horizontal e aceitar nomes completos dos dias em inglês | correção publicada; OCR real ainda precisa de confirmação

- 2026-12-19 | js/normalize.js | regra de tarde não ajustava inícios entre 1 e 5 nem virada para 00:30 | ajustar o início e normalizar a hora final para 24h | resolvido; 9 casos automatizados passaram
- 2026-12-19 | icons | icon-192.png e icon-512.png ainda não existiam | criar ícones locais para o PWA | resolvido
- 2026-12-19 | js/parser.js e js/app.js | seleção de nomes parecidos não existia e célula podia entrar no texto do nome | separar palavras de nomes e turnos, listar candidatas e lembrar fullName | resolvido; cenários sintéticos passaram, OCR real pendente

Veja [[Parser-e-OCR]] e [[Testes]].
