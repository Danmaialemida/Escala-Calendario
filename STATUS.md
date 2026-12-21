# Status do projeto

## Regra permanente para as alterações

Sempre atualizar as notas do Obsidian do projeto junto com mudanças de código ou decisões. Registrar a correção em `Docs/Brain-escala-calendario/Bugs.md`, atualizar o estado em `Docs/Brain-escala-calendario/00-Index.md` e revisar a nota técnica relacionada. Manter este arquivo de status sincronizado quando o andamento ou as regras de trabalho mudarem.

## Estado atual

- 2026-12-21: opção de turno manhã/dia ou noite na tela inicial; interface toda em inglês; cache v10. Falta testar no celular.
- 2026-12-21: corrigidos localmente a folga sem aviso em célula vazia, a perda dos avisos de incerteza, a leitura de VAC e o cache (v7).
- 2026-12-21: leitura refeita célula por célula. Com a foto real, no Edge do computador, os 7 dias do Daniel saíram corretos até o ICS. Publicado em `main`. Falta testar no celular e testar fotos de outras semanas.

Histórico de 2026-12-19:

- Correção do reconhecimento dos cabeçalhos SUN, MON, TUE, WED, THUR, FRI e SAT publicada em `main` no GitHub.
- O parser agora considera a sequência horizontal, para evitar misturar tabelas lado a lado, e reconhece abreviações e nomes completos em inglês.
- Também tolera um caractere errado e até dois dias ausentes no cabeçalho; três regressões sintéticas passaram.
- Cada cabeçalho é associado à seção da tabela logo abaixo dele, evitando procurar o nome em outro quadro.
- Cache do service worker atualizado para v6, para substituir os arquivos antigos nos dispositivos.
- OCR tenta duas combinações de imagem/modo e exibe quantidade de palavras e rótulos de dias se continuar falhando.
- Verificação de sintaxe e regressão sintética com tabelas sobrepostas passaram.
- O usuário confirmou que o GitHub Pages está ativo; o código e cache v6 mais recentes foram enviados para `main`.
- O erro de cabeçalho persistiu no último teste do usuário; o modo duplo e o diagnóstico local foram enviados depois desse relato.
