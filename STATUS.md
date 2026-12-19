# Status do projeto

## Regra permanente para as alterações

Sempre atualizar as notas do Obsidian do projeto junto com mudanças de código ou decisões. Registrar a correção em `Docs/Brain-escala-calendario/Bugs.md`, atualizar o estado em `Docs/Brain-escala-calendario/00-Index.md` e revisar a nota técnica relacionada. Manter este arquivo de status sincronizado quando o andamento ou as regras de trabalho mudarem.

## Estado atual

- Correção do reconhecimento dos cabeçalhos SUN, MON, TUE, WED, THUR, FRI e SAT publicada em `main` no GitHub.
- O parser agora considera a sequência horizontal, para evitar misturar tabelas lado a lado, e reconhece abreviações e nomes completos em inglês.
- Também tolera um caractere errado e até dois dias ausentes no cabeçalho; três regressões sintéticas passaram.
- Cada cabeçalho é associado à seção da tabela logo abaixo dele, evitando procurar o nome em outro quadro.
- Cache do service worker atualizado para v4, para substituir o parser antigo nos dispositivos.
- Verificação de sintaxe e regressão sintética com tabelas sobrepostas passaram. O OCR real da foto ainda aguarda teste; o navegador e o OCR não estão disponíveis nesta sessão.
- O usuário confirmou que o GitHub Pages está ativo; os commits mais recentes de OCR e cache foram publicados depois dessa confirmação.

