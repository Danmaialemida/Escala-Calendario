---
tipo: infraestrutura
app: escala-calendario
tags: [escala-calendario, infra]
---

# Infraestrutura

Voltar: [[00-Index]]

## Onde roda

- Navegador do celular, Android e iPhone
- Hospedagem: GitHub Pages, repositório público
- Acesso só por link, sem APK nem AAB

## O que o app não usa

- Servidor, banco de dados, login
- Chave de API, e-mail do usuário, analytics
- IA de qualquer tipo
- Qualquer serviço pago

## Dados

- Foto: processada no aparelho, nunca enviada
- localStorage: só o nome do usuário, o nome completo escolhido, o período do turno e o fuso horário
- Calendário: arquivo ICS importado pelo próprio celular

## Dependência externa

- Tesseract.js carregado por CDN (jsdelivr). Primeiro uso precisa de internet; depois fica em cache

Veja também: [[Decisoes]], [[Deploy]]
