# Builds e envio às lojas

Os workflows são manuais e usam as credenciais remotas do projeto caioferreira21/nova-alianca-saude-app.

Consulte o [registro de publicação](PLAY_CONSOLE_RELEASE.md#situação-em-05122026) para identificar os binários já gerados e as pendências da API.

## Gerar Android e iOS

```sh
npx eas-cli@latest workflow:run .eas/workflows/build-production.yml
```

Equivalente ao comando solicitado, com o perfil explícito:

```sh
npx eas-cli@latest build --platform all --profile production
```

## Enviar para testes

Para enviar builds existentes, informe o ID do build correspondente a cada plataforma e use o perfil `internal`.

```sh
npx eas-cli@latest submit --platform android --profile internal --id "$ANDROID_BUILD_ID"
npx eas-cli@latest submit --platform ios --profile internal --id "$IOS_BUILD_ID"
```

O workflow abaixo gera novos builds antes do envio.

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

Os builds de 05/12/2026 foram gerados pela CLI a partir do commit local `784c6c8`. Os gatilhos de push exigem a integração do repositório GitHub com o projeto Expo.
