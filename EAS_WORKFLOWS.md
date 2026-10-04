# Builds e envio às lojas

Os workflows são manuais e usam as credenciais remotas do projeto caioferreira21/nova-alianca-saude-app.

## Gerar Android e iOS

```sh
npx eas-cli@latest workflow:run .eas/workflows/build-production.yml
```

Equivalente ao comando solicitado, com o perfil explícito:

```sh
npx eas-cli@latest build --platform all --profile production
```

## Enviar para testes

```sh
npx eas-cli@latest workflow:run .eas/workflows/build-and-submit-internal.yml
```

O Android vai ao rascunho da faixa interna configurada em eas.json. O iOS vai à App Store Connect/TestFlight; a distribuição pública ainda depende da revisão da Apple.

Configure a assinatura iOS antes da primeira execução:

```sh
npx eas-cli@latest credentials:configure-build --platform ios --profile production
npx eas-cli@latest credentials:configure-build --platform ios --profile internal
```

Para o envio Android, configure a chave de conta de serviço no EAS Credentials. O primeiro AAB pode exigir envio manual pelo Play Console. Para o iOS, configure a conexão/chave da App Store Connect no Expo. Nunca coloque chaves no YAML ou no Git.

O repositório local ainda não tem commits. Os arquivos já podem ser executados via CLI; gatilhos de push só devem ser ativados depois de vincular o repositório GitHub ao projeto Expo.
