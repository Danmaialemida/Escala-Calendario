---
tipo: index
app: escala-calendario
atualizado: 2026-12-21
tags: [escala-calendario, index]
---

# Brain: Escala Calendário

PWA estático que lê a foto de uma escala de trabalho, acha a linha do usuário e gera um arquivo ICS para o calendário. Dono: Daniel, Regina, Saskatchewan.

## Mapa

- [[Infraestrutura]]: onde roda, o que não usa
- [[Arquitetura]]: arquivos, camadas e fluxo de telas
- [[Regras-de-negocio]]: OFF, VAC, horários, fuso, nomes parecidos
- [[Parser-e-OCR]]: como a tabela é lida
- [[Deploy]]: GitHub Pages e cache
- [[Testes]]: casos de teste e resultado esperado
- [[Bugs]]: erros conhecidos e corrigidos
- [[Skills]]: receitas reutilizáveis
- [[Decisoes]]: por que foi feito assim
- [[Regras-do-agente]]: como o agente deve trabalhar

## Estado atual

- 2026-12-21: opção de turno manhã/dia ou noite na tela inicial; interface toda em inglês; cache v10
- 2026-12-21: foto real lida no Edge do computador, 7 de 7 dias do Daniel corretos, até gerar o ICS. Publicado em `main`; falta testar no celular. Limites em [[Bugs]] e medições em [[Testes]]
- 2026-12-21: célula vazia, avisos de incerteza, VAC e cache v7 corrigidos
- Parser/OCR agora tentam modos alternativos e exibem diagnóstico local; regressões sintéticas passaram

- Projeto implementado a partir do esqueleto; normalização e parser passaram testes locais sintéticos
- Ícones locais criados
- Tela de escolha de nomes parecidos implementada; falta validar com foto real
- GitHub Pages está ativo, conforme confirmação do usuário; últimas alterações ainda precisam ser servidas para validar no celular

