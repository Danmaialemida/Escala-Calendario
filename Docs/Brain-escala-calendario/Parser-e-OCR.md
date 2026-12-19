---
tipo: tecnico
app: escala-calendario
tags: [escala-calendario, ocr, parser]
---

# Parser e OCR

Voltar: [[00-Index]]

## Etapas

1. Pré-processar a imagem no canvas
2. Tesseract devolve palavras com caixa
3. Achar a linha de cabeçalho com SUN, MON, TUE, WED, THUR, FRI, SAT
4. Achar as datas acima de cada dia
5. Achar o nome do usuário e a faixa vertical da linha (se houver mais de uma candidata, pedir a escolha)
6. Jogar cada texto da faixa na coluna mais próxima
7. Normalizar cada célula
8. Marcar como incerta a célula vazia ou fora do padrão

## Pontos frágeis

- Letra de mão confunde o OCR
- Foto torta ou com sombra quebra o alinhamento das colunas
- Anotações à mão como Cat 1 perto das datas
- Quinta-feira escrita como THUR
- Nomes parecidos na mesma foto: o parser devolve todas as candidatas e o app pede a escolha ao usuário

## Ajustes, em ordem

1. Limiar de binarização em preprocess.js, ou desligar
2. Modo de segmentação do Tesseract e lista de caracteres permitidos
3. Tolerâncias do parser
4. A validação manual é sempre o plano B

Relacionado: [[Bugs]], [[Skills]], [[Testes]]
