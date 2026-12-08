> Fluxo atual de branches, testes e publicação: [GitFlow mobile](docs/GITFLOW.md). As instruções anteriores de pipeline abaixo são históricas.

# Pipeline de publicação mobile

Um push na branch `homolog` inicia **Pipeline mobile - build, homologação e produção** no GitHub Actions. As três etapas aparecem no gráfico da mesma execução:

1. **Builds.** Roda os testes, TypeScript e lint. Compila Android e iOS no Expo e registra os IDs e números dos dois builds.
2. **Homologação.** A execução aguarda **Review deployments** para o ambiente `homologacao`. Após aprovação, o Android vai ao teste interno do Google Play e o iOS ao grupo **Nova Alianca - Teste interno** no TestFlight.
3. **Produção.** Depois de testar os dois builds, aprove o ambiente `production` na mesma execução. O Android aprovado é promovido à faixa de produção. O mesmo build iOS é enviado à revisão da Apple, com publicação após a aprovação. O Google Play aplica as etapas de revisão e publicação gerenciada configuradas na conta.

Se um envio falhar, execute novamente apenas os jobs que falharam. Os jobs de publicação reutilizam os IDs e números do estágio de build. Como o binário é o mesmo nos dois ambientes, os builds usam a API pública da Nova Aliança Saúde.

## Configuração no GitHub

Em **Settings → Environments**, configure os ambientes `homologacao` e `production`. Ative **Required reviewers** em ambos, selecione os responsáveis e permita a branch `homolog` se houver restrição de branches. A publicação falha se o ambiente estiver sem revisores obrigatórios.

- **Repository secret** `EXPO_TOKEN` autentica o GitHub no Expo.
- **Secrets do ambiente `production`** `PLAY_SERVICE_ACCOUNT_JSON`, `ASC_KEY_ID`, `ASC_ISSUER_ID` e `ASC_KEY_P8` autorizam a promoção no Google Play e no App Store Connect. Use o conteúdo do arquivo .p8 no último secret.

As chaves de assinatura e de envio para homologação ficam no EAS Credentials. Cadastre os testadores nas lojas e mantenha os termos, metadados e declarações obrigatórias atualizados.

O [registro de publicação](PLAY_CONSOLE_RELEASE.md) reúne os builds e bloqueios anteriores.
