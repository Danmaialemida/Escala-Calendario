---
tipo: testes
app: escala-calendario
tags: [escala-calendario, testes]
---

# Testes

Voltar: [[00-Index]]

## Normalização de horário

Execução local em Node.js: os nove casos abaixo passaram.

| Texto | Esperado |
| --- | --- |
| 6-12 | 06:00 às 12:00 |
| 6-230 | 06:00 às 14:30 |
| 630-3 | 06:30 às 15:00 |
| 930-6 | 09:30 às 18:00 |
| 12-630 | 12:00 às 18:30 |
| 10-630 | 10:00 às 18:30 |
| 4-1230 | 16:00 às 00:30 |
| traço | OFF |
| VAC | férias |

## Escala real: Evening Shifts, 13 a 19 de dezembro de 2026, nome Daniel

| Dia | Turno |
| --- | --- |
| 13 | 06:00 às 12:00 |
| 14 | 06:00 às 12:00 |
| 15 | 06:00 às 12:00 |
| 16 | 06:00 às 14:30 |
| 17 | OFF |
| 18 | OFF |
| 19 | 06:00 às 12:00 |

## ICS

- Abrir no Google Agenda (Android) e no Calendário (iPhone)
- Conferir horário, OFF e VAC como dia inteiro, e que reimportar não duplica

## Nomes parecidos

- Testar com duas linhas Daniel e Daniel M: deve abrir a tela de escolha
- Depois de escolher, a semana seguinte não deve perguntar de novo

Validação local do parser: passaram os casos Daniel, Daniel/Daniel M, escolha explícita e memória de fullName, com palavras OCR sintéticas.

Regressão de cabeçalho: passou cenário sintético com tabelas lado a lado e empilhadas; Daniel foi associado à seção correta e retornou as datas 13 a 19 e os turnos esperados. A foto JPEG ainda não foi processada por OCR neste ambiente.

Também passaram três variantes com cabeçalhos limpos, erros de OCR de um caractere (`5UN`, `M0N`, `FR1`) e `SUN` ausente. O OCR real da imagem continua pendente.

O adaptador do Tesseract passou teste com worker simulado: configuração `eng`, modo de página solicitado, extração TSV para caixas de palavras e encerramento do worker. Esse teste não executa o OCR da foto real.

## Foto de referência

- A imagem contém várias tabelas na mesma foto. Uma simulação com cabeçalho de outra tabela antes da tabela do Daniel passou e retornou os dias 13 a 19 esperados.
- 2026-12-21: foto da semana de 20 a 26 de dezembro de 2026, no Edge do computador, com o OCR real. Daniel saiu 7 de 7, até o ICS.
- Medição com as 13 pessoas da foto (91 células, gabarito lido visualmente) e versões alteradas da mesma foto:

| Versão da foto | Nomes achados | Células certas | Erradas sem alerta |
| --- | --- | --- | --- |
| Original | 13 de 13 | 80 de 91 | 0 |
| Inclinada 2 graus | 13 de 13 | 73 de 91 | 0 |
| Inclinada 4 graus | 2 de 13 | 7 de 14 lidas | 0 |
| Reduzida (cerca de 1600 px) | 13 de 13 | 72 de 91 | 0 |
| Com sombra | 13 de 13 | 76 de 91 | 0 |

- Limite: a lista de turnos conhecidos inclui os desta mesma foto; falta medir com fotos de outras semanas.
- Publicado em `main`; ainda não testado no celular.

Os horários abaixo são da opção manhã/dia. O turno real do Daniel é à noite, 18:30 às 03:00 do dia seguinte: com a opção noite, a foto real gerou esse horário no ICS (Edge do computador). Veja [[Regras-de-negocio]].

Esperado para Daniel, lido visualmente da foto (terça tem rasura, confirmar):

| Dia | Turno |
| --- | --- |
| 20 | 06:30 às 15:00 |
| 21 | 06:30 às 15:00 |
| 22 | OFF |
| 23 | 06:30 às 15:00 |
| 24 | OFF |
| 25 | OFF |
| 26 | OFF |

## Variedade de fotos

- Testar com duas ou três semanas diferentes de escala
- Testar com fotos tiradas à mão, tortas e com sombra

Resultados dos testes vão em [[Bugs]].
