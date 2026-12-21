---
tipo: regras
app: escala-calendario
tags: [escala-calendario, regras]
---

# Regras de negócio

Voltar: [[00-Index]]

- Traço na linha do usuário vira evento de dia inteiro chamado OFF
- VAC vira evento de dia inteiro chamado VAC
- Horário sem dois pontos: 930 é 9:30, 6 é 6:00, 630 é 6:30
- Fim menor ou igual ao início: soma 12 ao fim (930-6 vira 09:30 às 18:00)
- O turno do Daniel na tabela Evening Shifts é à noite: 630-3 é 18:30 às 03:00 do dia seguinte. A opção "Meu turno é" da tela inicial ("Day" ou "Evening") fica salva no aparelho; à noite, inícios de 1 a 11 da manhã e seus fins avançam 12 horas. Inícios ao meio-dia ou à tarde não mudam
- Fuso padrão: America/Regina, sem horário de verão
- Datas vêm do cabeçalho; se falhar, o usuário informa o primeiro dia
- Cada evento tem UID fixo, para reimportar sem duplicar
- Antes de gerar o ICS, o usuário vê o resumo e aprova
- O app nunca pede e-mail
- Se mais de uma linha da escala bater com o nome digitado (ex.: Daniel e Daniel M), o app mostra uma tela de escolha. O nome completo escolhido fica salvo em fullName e não é perguntado de novo se bater exatamente. Veja [[Parser-e-OCR]]

Casos pendentes de validação: veja [[Bugs]] e [[Testes]].
