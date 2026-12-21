---
tipo: decisoes
app: escala-calendario
tags: [escala-calendario, decisoes]
---

# Decisões

Voltar: [[00-Index]]

- PWA no GitHub Pages em vez de app Android, para funcionar também no iPhone, via link
- Sem IA e sem servidor: uso pessoal, infraestrutura zero
- OCR local com Tesseract.js: a foto não sai do aparelho
- Exporta ICS em vez de usar a API do Google Calendar: evita login, e-mail e verificação da Google
- Tela de validação obrigatória, por causa da letra de mão
- Tela de confirmação antes de enviar ao calendário
- Nenhuma camada de segurança extra: não há dado de usuário nem segredo no código; uso pessoal, esposa e talvez colegas
- Traço vira OFF e VAC aparece como VAC no calendário
- Nome repetido na escala resolvido com tela de escolha em vez de campo de função (cleaner, porter). A função não muda a leitura; o nome completo resolve. Campo de função fica como ideia futura, só se virar problema
- 2026-12-21: ler por célula, e não pela página inteira, porque o OCR geral se perde com a letra de mão
- 2026-12-21: não adivinhar a data; o usuário informa o domingo, pois uma semana errada estragaria o calendário
- 2026-12-21: a escala não indica AM/PM, então o usuário escolhe manhã/dia ou noite na tela inicial; exceções são corrigidas na validação
- 2026-12-21: interface, nome do app (Shift Calendar) e evento do calendário (Work) em inglês, a pedido do Daniel. Notas e comentários do código seguem em português

Veja [[Infraestrutura]].
