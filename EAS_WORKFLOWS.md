# Pipeline de publicação mobile

Um push na branch `homolog` inicia a pipeline **Publicação mobile** no Expo. O GitHub Actions registra o link da execução no log. As três etapas ficam na mesma execução do Expo e carregam os números dos builds automaticamente.

1. **Build.** Executa os testes, TypeScript e lint. Compila um Android e um iOS.
2. **Homologação.** Envia o Android ao teste interno do Google Play e o iOS ao grupo **Nova Alianca - Teste interno** do TestFlight. Os testadores validam os builds nos aparelhos.
3. **Produção.** Depois dos testes, aprove o job **Produção · aprovar os builds testados** na mesma execução do Expo. A pipeline promove o Android de homologação para produção e envia o mesmo build iOS para revisão da Apple, com liberação automática após a aprovação. O Google Play aplica as etapas de revisão e publicação gerenciada configuradas na conta.

O aprovador tem até 30 dias após o início da execução para liberar a promoção. Se uma plataforma falhar na publicação, execute novamente a partir dos jobs com falha no Expo para reutilizar os builds anteriores.

## Configuração

- Cadastre `EXPO_TOKEN` nos secrets do repositório GitHub, com acesso ao projeto Expo da Nova Aliança Saúde.
- Configure no EAS Credentials a assinatura iOS, a chave para envio ao App Store Connect e a conta de serviço do Google Play.
- No ambiente `production` do EAS, cadastre como secrets `PLAY_SERVICE_ACCOUNT_JSON`, `ASC_KEY_ID`, `ASC_ISSUER_ID` e `ASC_KEY_P8`. O último contém a chave privada da equipe Apple. Use permissões para publicação em produção.
- Cadastre os testadores nas lojas e mantenha os termos, metadados e declarações obrigatórias atualizados.

O binário é o mesmo nas duas etapas de publicação. Por isso, o build usa a API pública da Nova Aliança Saúde. Mudanças que dependam de uma nova API precisam do backend correspondente antes do teste.

O [registro de publicação](PLAY_CONSOLE_RELEASE.md) reúne os builds e bloqueios anteriores.
