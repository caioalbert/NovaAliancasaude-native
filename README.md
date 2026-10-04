# Nova Aliança Saúde (app nativo)

App **Expo SDK 54** para beneficiários — mesma API do PWA [WHITELABEL](../WHITELABEL) (Next.js).

Use Node.js 20 (`nvm use`) para instalar dependências, validar e gerar builds.

## Login

- **CPF** + **senha** (4 primeiros dígitos do CPF, igual ao PWA `/login`)
- Token JWT via `POST /api/cliente/login` → armazenado com `expo-secure-store`
- Dados do plano via `GET /api/cliente/me`

## Configurar API

Copie `.env.example` para `.env`:

```bash
# Produção (padrão)
EXPO_PUBLIC_API_URL=https://novaaliancasaude.com.br

# API local (Next na mesma rede Wi‑Fi)
EXPO_PUBLIC_API_URL=http://192.168.1.5:3000
```

**Importante:** a API precisa retornar `token` no login e aceitar `Authorization: Bearer`. Faça deploy do projeto `WHITELABEL` no Vercel antes de testar o login em produção.

## Rodar

```powershell
cd C:\Users\Konia\Projects\vida-integral-app
npm.cmd install
npm.cmd exec expo start
```

## Branding

- Verde `#006B54`, logo em `assets/images/logo-nova-alianca.png`
- Pacote Android: `com.nova.alianca.saude` (alinhado ao app criado no Google Play Console)
- Bundle iOS: `br.com.novaalianca.saude`

## Privacidade

A política pública fica em `https://novaaliancasaude.com.br/privacidade` e o fluxo de exclusão em `https://novaaliancasaude.com.br/exclusao-de-conta`.
