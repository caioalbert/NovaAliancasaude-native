# Homologação e publicação nas lojas

## Homologação

Um push na branch `homolog` dispara **Homologação - TestFlight e Google Play interno** no GitHub Actions. O Expo roda os testes, a checagem de tipos e o lint antes de compilar. O iOS vai para o grupo **Nova Alianca - Teste interno** no TestFlight. O Android vai para a faixa de teste interno do Google Play.

O repositório precisa do secret `EXPO_TOKEN`. A assinatura iOS e as chaves de envio da Apple e do Google Play ficam no EAS Credentials. Os testadores precisam estar cadastrados no grupo ou na faixa correspondente. Se a Apple bloquear um envio por termos pendentes, o titular da conta deve resolvê-los no App Store Connect.

Use os números exibidos nas lojas para identificar o par testado. Os builds usam a mesma URL de API da versão pública, porque a promoção reutiliza os binários. Mudanças que dependem de uma nova API precisam do backend correspondente antes do teste.

## Produção

Depois de aprovar os dois builds, execute **Produção - promover builds homologados** no GitHub Actions a partir da branch `main`. Informe a versão iOS, o número do build no TestFlight e o `versionCode` Android da faixa interna.

A pipeline usa os binários já enviados à homologação. No Google Play, move a versão indicada da faixa interna para produção. No App Store Connect, seleciona o build informado e envia a versão para revisão. A App Store publica após a aprovação da Apple. O Google Play pode aplicar as etapas de revisão e publicação gerenciada configuradas na conta.

Configure estes secrets no ambiente GitHub `production`:

- `PLAY_SERVICE_ACCOUNT_JSON` com a chave da conta de serviço autorizada a publicar no Google Play.
- `ASC_KEY_ID`, `ASC_ISSUER_ID` e `ASC_KEY_P8` com a chave de equipe autorizada a enviar versões para revisão no App Store Connect. O valor de `ASC_KEY_P8` é o conteúdo do arquivo .p8.

Mantenha a ficha, os dados de revisão e as declarações obrigatórias de cada loja atualizados. As plataformas executam a promoção em jobs separados. Se uma delas falhar, rode novamente apenas o job que falhou.

O [registro de publicação](PLAY_CONSOLE_RELEASE.md) reúne os builds e bloqueios anteriores.
