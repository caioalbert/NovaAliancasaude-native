> Fluxo atual de branches, testes e publicação: [GitFlow mobile](docs/GITFLOW.md). As instruções anteriores de pipeline abaixo são históricas.

# Nova Aliança Saúde (app nativo)

App **Expo SDK 57** para beneficiários — mesma API do PWA [WHITELABEL](../WHITELABEL) (Next.js).

Use Node.js 20 (`nvm use`) para instalar dependências, validar e gerar builds.

## Login

- **Primeiro acesso:** botão na tela de login abre `/primeiro-acesso`. O CPF é validado na base por `POST /api/cliente/primeiro-acesso`; somente cadastros elegíveis avançam para os 4 primeiros dígitos do CPF e a criação obrigatória de senha pessoal.
- **Erros:** CPF não cadastrado ou credenciais incorretas mostram “CPF ou senha inválido.”. Cadastro com primeiro acesso concluído mostra “Usuário já teve o primeiro acesso.”. Falhas de rede, limite de tentativas e ativação pendente mantêm mensagens específicas.
- **Senha pessoal:** mesmas regras do WHITELABEL: 8 a 128 caracteres, letras e números, sem obrigação de maiúsculas ou símbolos. Senhas comuns, repetidas ou que contenham o CPF são recusadas no app e na API.
- **Próximos acessos:** CPF + senha pessoal. Em **Esqueceu a senha?**, informe o CPF, digite o código enviado ao e-mail mascarado (exemplo `ca*****`) e depois informe e repita a nova senha. O código vale por 15 minutos.
- O token temporário de criação de senha fica somente em memória, é descartado ao sair da tela e não abre a conta. O token de acesso é armazenado com `expo-secure-store` após validar a sessão e carregar o cadastro.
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

## Consultas e Plano Familiar

Em **Consultas**, o beneficiário acompanha encaminhamentos e agendamentos da Rapidoc. Para agendar, ele seleciona um encaminhamento pendente e um horário. A tela usa `/api/cliente/servicos-saude`.

Em **Dependentes**, o titular do Plano Individual pode mudar para o Familiar cadastrando o primeiro dependente no mesmo formulário. O app recebe a mensalidade do WhiteLabel. Para testar o fluxo completo em produção, a API de upgrade precisa estar publicada com a migração correspondente.

Com o cenário de demonstração publicado no WhiteLabel, a conta Teste pode executar os fluxos de pagamentos, telemedicina, consultas e upgrade familiar sem gerar cobrança ou atendimento real. Para repetir o teste, use **Minha Conta → Reiniciar demonstração**.

O [registro de publicação](PLAY_CONSOLE_RELEASE.md) reúne os builds das lojas e as pendências de produção. O [guia do Expo](EAS_WORKFLOWS.md) descreve a geração e o envio para testes internos.

## Rodar

Execute no diretório `NovaAlianca-native`.

```powershell
npm.cmd install
npm.cmd exec expo start
```

Validação local: `npm test`, `npx tsc --noEmit` e `npm run lint`. Os testes de autenticação usam dados sintéticos e não enviam e-mails.

## Branding

- Verde `#006B54`, logo em `assets/images/logo-nova-alianca.png`
- Pacote Android: `com.nova.alianca.saude` (alinhado ao app criado no Google Play Console)
- Bundle iOS: `br.com.novaalianca.saude`

## Privacidade

A política pública fica em `https://novaaliancasaude.com.br/privacidade` e o fluxo de exclusão em `https://novaaliancasaude.com.br/exclusao-de-conta`.

## Assinatura Android local

O build release não utiliza a chave de debug. Configure `NOVA_ANDROID_KEYSTORE`,
`NOVA_ANDROID_STORE_PASSWORD`, `NOVA_ANDROID_KEY_ALIAS` e `NOVA_ANDROID_KEY_PASSWORD`
para builds Gradle locais. No EAS, utilize as credenciais de distribuição gerenciadas
pelo serviço e confira a assinatura do artefato antes de publicar.
