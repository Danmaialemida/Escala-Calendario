---
tipo: tecnico
app: escala-calendario
tags: [escala-calendario, ocr, parser]
---

# Parser e OCR

Voltar: [[00-Index]]

## Etapas

1. Pré-processar a imagem no canvas.
2. Tesseract devolve palavras com caixa.
3. Localizar cabeçalhos SUN, MON, TUE, WED, THUR, FRI e SAT.
4. Localizar as datas acima de cada dia.
5. Achar o nome e a faixa vertical da linha do usuário.
6. Associar cada texto à coluna mais próxima.
7. Normalizar cada célula e marcar resultados incertos.

## Fotos com várias tabelas

Uma foto pode ter tabelas lado a lado ou empilhadas. O parser procura sequências horizontais ordenadas de dias e limita a busca do nome à seção entre um cabeçalho e o próximo. Os cabeçalhos usam inglês (`SUN`, `MON`, `TUE`, `WED`, `THUR`, `FRI`, `SAT`); o idioma da interface não altera o OCR, que usa `eng`. O parser aceita nomes completos, pequenos erros de um caractere e sequências com pelo menos cinco dias em ordem. O OCR tenta a foto original em modo de texto esparso e, se falhar, a versão tratada em outro modo, extraindo caixas do TSV. A confirmação real da JPEG ainda está pendente.

## Pontos frágeis

- Letra de mão confunde o OCR.
- Foto torta ou com sombra pode quebrar o alinhamento.
- Anotações à mão próximas às datas podem confundir a leitura.
- Nomes parecidos podem exigir escolha manual.

Veja [[Bugs]] e [[Testes]].

