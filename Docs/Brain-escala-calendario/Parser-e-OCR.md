---
tipo: tecnico
app: escala-calendario
tags: [escala-calendario, ocr, parser]
---

# Parser e OCR

Voltar: [[00-Index]]

## Caminho principal (desde 2026-12-21)

1. js/grid.js acha as células: áreas de papel cercadas pelas linhas impressas. Oito células seguidas formam uma linha da escala.
2. O OCR lê só a célula do nome de cada linha.
3. Cada dia é limpo (linhas da tabela e marcas apagadas) e classificado como vazio, traço ou texto. Traço é detectado pelo desenho, sem OCR.
4. js/shifts.js junta várias leituras e escolhe o turno plausível mais próximo. A lista KNOWN_SHIFTS tem os turnos já vistos; horário fora dela é aceito se lido igual duas vezes, sempre com pedido de conferência.
5. A tela de validação mostra o recorte da foto de cada dia. O usuário informa a data do domingo.

Se não achar a tabela ou o nome, o app usa o caminho alternativo abaixo.

## Caminho alternativo: página inteira

1. Pré-processar a imagem no canvas.
2. Tesseract devolve palavras com caixa.
3. Localizar cabeçalhos SUN, MON, TUE, WED, THUR, FRI e SAT.
4. Localizar as datas acima de cada dia.
5. Achar o nome e a faixa vertical da linha do usuário.
6. Associar cada texto à coluna mais próxima.
7. Reler cada célula em um recorte ampliado (números, `-`, `:` e VAC).
8. Normalizar e marcar como incerto: célula vazia, leituras divergentes, data não lida, coluna estimada ou célula escura.

## Fotos com várias tabelas

Uma foto pode ter tabelas lado a lado ou empilhadas. O parser procura sequências horizontais ordenadas de dias e limita a busca do nome à seção entre um cabeçalho e o próximo. Os cabeçalhos usam inglês (`SUN`, `MON`, `TUE`, `WED`, `THUR`, `FRI`, `SAT`); o idioma da interface não altera o OCR, que usa `eng`. O parser aceita nomes completos, pequenos erros de um caractere e cabeçalhos com pelo menos três dias alinhados, estimando os demais. O OCR tenta a versão tratada em modo de texto esparso e, se falhar, a foto original em outro modo. A JPEG real foi testada em 2026-12-21 e ainda falha; veja [[Bugs]].

## Pontos frágeis

- Letra de mão confunde o OCR.
- Foto torta ou com sombra pode quebrar o alinhamento.
- Anotações à mão próximas às datas podem confundir a leitura.
- Nomes parecidos podem exigir escolha manual.

Veja [[Bugs]] e [[Testes]].
