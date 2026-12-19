---
tipo: index
app: escala-calendario
atualizado: 2026-12-19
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

- Parser/OCR agora tentam modos alternativos e exibem diagnóstico local; regressões sintéticas passaram, falta confirmar a JPEG no celular

- Projeto implementado a partir do esqueleto; normalização e parser passaram testes locais sintéticos
- Ícones locais criados
- Tela de escolha de nomes parecidos implementada; falta validar com foto real
- GitHub Pages está ativo, conforme confirmação do usuário; últimas alterações ainda precisam ser servidas para validar no celular


