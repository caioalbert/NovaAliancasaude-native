> Fluxo atual de branches, testes e publicação: [GitFlow mobile](docs/GITFLOW.md). As instruções anteriores de pipeline abaixo são históricas.

# Publicação da Nova Aliança Saúde

## Situação em 05/12/2026

O WhiteLabel publicou Consultas na Nova Aliança. A rota do portal direciona visitas sem sessão ao login, a API exige autenticação e a consulta de especialidades da Rapidoc retornou HTTP 200. [Deploy na Vercel](https://vercel.com/caio-alberto-ferreiras-projects/whitelabel/2BCTDFsfnN1ucn1v11TAMjdQuns1)

O Expo concluiu os dois builds no commit `784c6c8`.

| Plataforma | Versão | Binário e conferência |
| --- | --- | --- |
| Android | 1.0.0 (13) | `NovaAlianca-1.0.0-android-13.aab`. Assinatura válida, pacote `com.nova.alianca.saude` e API alvo 36. [Build no Expo](https://expo.dev/accounts/caioferreira21/projects/nova-alianca-saude-app/builds/9baa2723-08fc-493f-8c96-3f42e9dfaced) |
| iOS | 1.0.0 (16) | `NovaAlianca-1.0.0-ios-16.ipa`. Identificador `br.com.novaalianca.saude`, SDK iOS 26.5 e perfil de distribuição presente. [Build no Expo](https://expo.dev/accounts/caioferreira21/projects/nova-alianca-saude-app/builds/53eb8187-f5bb-41ac-addb-e5823e8d724b) |

Os binários, o ícone e o banner do Google Play estão na [pasta local da release](../RELEASES_NOVA_ALIANCA/2026-12-05/).

O envio do build iOS (16) ao grupo **Nova Alianca - Teste interno** foi executado em 05/12. A Apple bloqueou o envio por um termo obrigatório pendente ou expirado (`EAS_ASC_REQUIRED_AGREEMENTS_MISSING_OR_EXPIRED`). O titular da conta deve revisar os termos em [App Store Connect → Business](https://appstoreconnect.apple.com/business) e, se solicitado, em [Apple Developer → Account](https://developer.apple.com/account). Após o aceite, repetir o envio do build já compilado. [Submissão no Expo](https://expo.dev/accounts/caioferreira21/projects/nova-alianca-saude-app/submissions/08625438-3695-4d8a-bc5f-eed80e943b43)

O próximo teste do upgrade familiar depende do backup verificado do Supabase de produção, da migração e do deploy do backend. O envio destes builds ao Play Console e ao TestFlight, a validação em aparelhos e a revisão pública pelas lojas seguem pendentes. Consulte o [guia de envio](EAS_WORKFLOWS.md) para usar os builds já gerados.

## Histórico de outubro de 2026

As seções seguintes registram as verificações, os rascunhos e os builds de outubro.

## Aplicativo das lojas

Os builds Android e iOS vêm do projeto `NovaAlianca-native`, em React Native/Expo. Login, troca de senha, navegação e tela inicial usam componentes nativos. A consulta ao código em `app`, `components`, `contexts` e `lib` encontrou um único uso de WebView: o mapa da Farmácia Popular, exibido dentro da tela nativa. O aplicativo consome a API do sistema para os dados e a autenticação.

## Site publicado

- PR [WHITELABEL #10](https://github.com/caioalbert/WHITELABEL/pull/10) integrado. Commit de produção: `c2e85594879f824a570c18c7eea0463f7aa899de`; implantação Vercel concluída.
- A consulta inicial de Farmácia Popular traz medicamentos e regiões, sem baixar os endereços de todas as lojas. Endereços são consultados por UF/cidade, em páginas de até 20 lojas.
- A localização é opcional. O usuário pode selecionar a região manualmente quando recusa a permissão ou quando a localização falha.
- O mapa usa a logo da Pague Menos nos marcadores e uma URL versionada para o recurso gráfico.
- Service worker v7 publicado, com revalidação dos recursos mutáveis e atualização ao reabrir a aplicação. APIs autenticadas não são armazenadas no cache do service worker.
- Cloudflare foi ajustada, com autorização, para respeitar os cabeçalhos do site. Resposta pública de `/sw.js` conferida: `Cache-Control: no-cache, max-age=0, must-revalidate`.
- A política pública de privacidade contém o uso opcional de localização.
- PR [WHITELABEL #11](https://github.com/caioalbert/WHITELABEL/pull/11) integrado para corrigir o rodapé, que ainda continha o e-mail antigo. Commit `13d09fa9a1cc98d5a7d3851f11e9078dc0e41be8`; checks remotos, prévia e implantação de produção passaram. Conferência pública confirmou o contato correto no rodapé, a ausência do contato antigo e as páginas legais acessíveis. A Cloudflare transforma o link de e-mail; o endereço público foi decodificado para comparação. Não foi testado o recebimento de mensagens na caixa postal.

**Limite da proximidade:** a localização seleciona a cidade. No site, a ordenação por distância considera somente as lojas geocodificadas da página atual. Ainda falta uma base de coordenadas validada para garantir as lojas mais próximas entre todas as lojas da região. No app nativo, o fluxo atual consulta a região, sem ordenação completa por distância.

## Validação concluída

| Verificação | Resultado e escopo |
| --- | --- |
| CI do site | 19 arquivos, 145 testes; lint, TypeScript e build passaram. |
| Interface local do mapa | 11 verificações passaram, com banco isolado e SDK do Google simulado. |
| Produção pública | Passou: recursos publicados, cache, logo versionada, política de privacidade e rejeição de acesso anônimo. |
| Rede do app nativo | 12 verificações passaram usando o código TypeScript real, servidor HTTP local e token sintético. Incluem timeout, cancelamento, JSON inválido e geocodificação sem resposta. |
| App nativo | TypeScript, lint dos arquivos alterados e exportação de bundles Hermes Android/iOS passaram. |
| Novo login por código | 158 testes em 20 arquivos passaram, além de TypeScript, lint e build do site. Interface local em tela de celular passou: CPF, código incorreto, código válido, painel e logout. Nenhum e-mail real foi enviado nesses testes. |
| Banco do novo login | PostgreSQL local confirmou uso único, limites sob concorrência, expiração, revogação, troca de contato e bloqueio de CPF duplicado. Em produção, a migração foi executada e o acesso do servidor passou; acesso anônimo às três tabelas e à função de identidade foi negado. |
| Permissões nativas | Configuração gerada conferida: localização apenas em primeiro plano; sem localização em segundo plano, movimento ou serviço de localização em primeiro plano no Android. |

## Senha inicial e troca obrigatória

- O login anterior por código foi integrado no PR [#12](https://github.com/caioalbert/WHITELABEL/pull/12), commit `c04eaf8d450e97799773c688da00abe77f74b66b`. A migração correspondente e as variáveis de produção do Resend foram aplicadas; esse fluxo foi substituído pela alteração abaixo.
- A alteração solicitada para **CPF + senha inicial + criação obrigatória de senha pessoal** foi integrada à principal no PR [#13](https://github.com/caioalbert/WHITELABEL/pull/13), commit `0f5a7e3b017d47f89fc4a43c4b90dee58eb5e99b`. CI, prévia e status Vercel da implantação passaram. A página pública, hidratada no navegador, mostrou CPF, senha e o botão de primeiro acesso/recuperação.
- A senha inicial aleatória não expira antes do primeiro uso. O primeiro uso válido a consome e abre imediatamente a criação da senha pessoal. Durante essa etapa, há apenas uma autorização restrita de 20 minutos; o cliente não recebe acesso à conta. A sessão completa de 24 horas só é criada após salvar uma senha pessoal diferente.
- O servidor usa o e-mail cadastrado e identifica o cliente pelo nome. O responsável autorizou o recebimento e encaminhamento pela empresa quando o e-mail é compartilhado.
- Verificação da nova implementação: **165 testes em 21 arquivos**, TypeScript, lint e build passaram. PostgreSQL isolado confirmou limites concorrentes, consumo único, validade após 45 dias, revogação, autorização restrita, bloqueio de acesso anônimo e armazenamento privado dos hashes.
- A interface local em tela de 390 px passou: senha incorreta, primeiro uso, redefinição imediata, ausência de acesso antes da troca, rejeição de reutilização, sessão de 24 horas, login posterior com senha pessoal e logout. Evidências: `login-senha-testes-ui-local.json` e `login-redefinicao-obrigatoria-390.png`.
- O app nativo foi adaptado ao mesmo fluxo; TypeScript, lint e exportação Android/iOS/web passaram. A autorização temporária de redefinição fica apenas em memória; o token completo só é persistido após a senha pessoal ser salva.
- A migração nova `customer_password_onboarding.sql` foi executada no Supabase de produção em 03/10/2026, após autorização específica. A interface confirmou sucesso; o acesso do servidor à tabela de credenciais e à coluna nova de sessões retornou HTTP 200 sem ler registros, e o acesso anônimo retornou HTTP 401/42501. Não foi enviada mensagem de acesso em massa a clientes.
- Dez verificações da API publicada passaram: documento inválido, impossibilidade de escolher o destinatário no pedido, atualização exigida para cliente antigo, senha incorreta sem sessão, resposta genérica para documento inexistente e bloqueio de troca de senha/dados/mapa sem autenticação. O documento sintético foi previamente confirmado inexistente no banco. Nenhum e-mail de cliente foi enviado; essa verificação não substitui o teste completo com conta de demonstração e aparelhos físicos. Evidências: `password-production-schema.json`, `password-production-smoke.json`, `password-production-ui.json` e `login-senha-producao-390.png`.
- O modelo HTML corrigido, com logo, nome fictício e a indicação **Válida até o primeiro uso**, foi enviado somente ao Gmail de teste autorizado. Resend confirmou entrega do e-mail `01a10314-6ba1-7ee1-99d3-3198295cd13f`. Prévia: `EMAIL_PRIMEIRO_ACESSO_PREVIA.html`.

Relatórios locais: `mapa-producao-20261003.json`, `farmacia-popular-regiao-testes.json`, `app-nativo-rede-testes-20261003.json` e `suporte-producao-20261003.json`, nesta pasta.

**Não concluído:** instalação e teste em aparelho físico; interface do mapa em produção com sessão de cliente autenticada. A aba do cliente disponível estava deslogada. Os builds de distribuição Android e iOS foram concluídos e baixados; ainda não foram instalados em aparelho físico nesta etapa.

## Revisão de qualidade e segurança

Foram corrigidos fluxos específicos de autenticação de sessão, acesso de dependentes, consulta regional, valores de plano no banco e atualização de cobrança. Falha temporária de rede/banco retorna erro de disponibilidade e preserva a sessão, evitando tratar indisponibilidade como logout. Atualizações de assinatura verificam o retorno do provedor antes de conceder a alteração no banco.

**A revisão completa permanece aberta.** A primeira tentativa de iniciar a ferramenta Codex Security falhou com `Could not read local file: node_modules`. A nova tentativa de iniciar o scan padrão também retornou falha do comando, sem criar um contexto de scan ou fornecer diagnóstico adicional. Nenhum scan completo foi criado ou concluído. Os testes acima e as verificações de fluxos específicos não equivalem a uma auditoria completa do repositório.

Pendências concretas:

1. Validar o fluxo completo da senha pessoal com conta fictícia e aparelhos físicos. A migração e o PR #13 já foram aplicados em produção.
2. Conta fictícia **Conta de Teste — TestFlight** criada em 03/10/2026. Login pela API publicada, perfil, plano, farmácias, ausência de faturas e revogação de sessão após logout validados. Senha pessoal estável disponível somente em `ACESSO_TESTFLIGHT_PRIVADO.txt`, fora do repositório. Falta verificar o login em aparelho físico e informar os campos privados de revisão. A conta não foi cadastrada como beneficiária real na telemedicina.
3. Finalizar os cenários concorrentes de mudança de plano e reconciliação entre Asaas e banco. As correções atuais reduzem inconsistências, mas não tornam as operações distribuídas atômicas.
4. Rever paginação, duração e concorrência do processamento de assinaturas vencidas. O cron foi adaptado ao plano Hobby, com execução diária; a remoção no provedor pode levar aproximadamente um dia, enquanto o bloqueio no app consulta a situação a cada requisição.
5. Concluir a revisão das políticas de acesso do banco em produção e a triagem dos alertas de dependências restantes. Não aplicar atualização forçada que quebre a compatibilidade com Expo.

## Android

- Pacote efetivo: `com.nova.alianca.saude`.
- AAB anterior concluído no Expo: versão 1.0.0, código 2. Esse artefato é anterior às correções atuais.
- Play Console: **teste interno ativo**, versão 1.0.0 (4) **Disponível para testadores internos**, após liberação expressamente autorizada e confirmada na interface em 03/10/2026 às 19:12 (Brasil). Publicação pública não concluída.
- Declarações de anúncios, ID de publicidade, governo e recursos financeiros haviam sido salvas.
- Política de privacidade salva no Play Console: `https://novaaliancasaude.com.br/privacidade`. A interface mostrou **A mudança foi salva** na conferência de 03/10/2026; botão Salvar desabilitado. Não houve envio para revisão nesta etapa.
- Restam acesso para revisão, classificação indicativa, público-alvo, Segurança dos dados e declaração de saúde.
- Em 03/10/2026, os campos privados de **Detalhes do login** foram preenchidos com a conta fictícia e instruções em inglês. O texto informa que a demonstração de telemedicina ainda está pendente; a confirmação de acesso total não foi marcada. Não foi clicado **Adicionar** nem **Salvar**. O Google informa nesta tela que os revisores precisam acessar todas as partes restritas do app; concluir essa pendência antes de declarar acesso integral.
- Confirmar o tipo e a elegibilidade atuais da conta de desenvolvedor; o registro histórico de conta pessoal não foi revalidado nesta etapa.
- Novo build Android concluído com as correções e novo login: versão 1.0.0, código 3, ID `6485a16c-e680-4ddb-a1fd-9328ce03a518`. Estado consultado: **FINISHED**, artefato disponível. [Acompanhar no Expo](https://expo.dev/accounts/caioferreira21/projects/nova-alianca-saude-app/builds/6485a16c-e680-4ddb-a1fd-9328ce03a518). Ainda falta instalar em teste interno, validar telas reais e completar a ficha e declarações.
- AAB baixado: `NovaAlianca-1.0.0-v3.aab`, 72.342.854 bytes. SHA-256: `dfaf05cb89111806d874c1396483a369f412d467d418dd18a23bb04e0556c7ec`.
- O prebuild Android encontrou arquivos gerados sem permissão de remoção. A pasta restante foi preservada em `android.prebuild-recovery-20261003` e o projeto Android foi regenerado com sucesso. O backup está excluído do upload EAS.
- Novo build com senha inicial e troca obrigatória: versão 1.0.0, código 4, ID `97d7ade9-5bc7-400b-adf5-f0583006a21b`. Estado confirmado: **FINISHED**. [Acompanhar no Expo](https://expo.dev/accounts/caioferreira21/projects/nova-alianca-saude-app/builds/97d7ade9-5bc7-400b-adf5-f0583006a21b). O AAB código 3 usa o fluxo anterior e não representa a implementação nova de senha pessoal.
- AAB atual baixado e integridade ZIP conferida: `NovaAlianca-1.0.0-v4.aab`, 72.343.721 bytes. SHA-256: `3fa3af4416b1a2103b228b58b694e43ed72ce285744745ddf11f35e08cf5d651`. Enviado e processado pelo Play Console. Após autorização específica, o pacote antigo código 2 foi removido da versão e o rascunho **1.0.0 (4)** foi salvo; a interface confirmou **Alterações salvas**. A revisão mostrou somente um aviso sobre ausência de arquivo de desofuscação, sem erro bloqueante.
- Lista selecionada e conferida: **Teste interno - Caio**, com apenas `caioalberto2104@gmail.com`. O responsável autorizou **Salvar e publicar** e o teste foi ativado. Link de participação conferido no Console após a liberação: `https://play.google.com/apps/internaltest/4700704886474671492`. Nome temporário indicado pelo Google: `com.nova.alianca.saude (unreviewed)`. A instalação ainda não foi validada.

## iOS

- Conta acessada: `MOB 85 DO BRASIL TECNOLOGIA LTDA`; equipe `N959K7L5ND`.
- Identificador `br.com.novaalianca.saude` registrado e confirmado na Apple, com autorização específica.
- Cadastro **Nova Aliança Saúde** criado e confirmado na Apple após autorização específica: ID Apple `6818701397`, iOS, Português (Brasil), SKU `nova-alianca-saude-ios`, acesso limitado; versão 1.0.0 com situação **Preparar para envio**.
- Subtítulo **Seu plano e benefícios** e categoria **Medicina** salvos e confirmados nas informações do app, após autorização específica. Textos para as duas lojas preparados em `FICHA_LOJAS_RASCUNHO.md`.
- Perfis locais de envio iOS no Expo preparados com `ascAppId: 6818701397` e equipe `N959K7L5ND`. Configuração não executa upload nem envia o app para revisão.
- Descrição, texto promocional, palavras-chave, URLs de suporte/marketing, versão 1.0.0 e copyright **2026 Nova Aliança Saúde** salvos e confirmados na Apple após autorização específica.
- Links de privacidade e de opções do usuário salvos e confirmados na Apple após o login manual do responsável: `https://novaaliancasaude.com.br/privacidade` e `https://novaaliancasaude.com.br/exclusao-de-conta`, respectivamente. O formulário de declaração de coleta de dados ainda não foi concluído.
- O responsável criou e vinculou a chave da App Store Connect pela CLI manual. O primeiro agendamento falhou porque o parâmetro de notas de teste é exclusivo do plano Enterprise; o parâmetro foi removido. A segunda tentativa terminou com código 0 e confirmou o upload do build 1.0.0 (3) à Apple. [Envio EAS a492a389-7b32-465a-8418-b84bb993a870](https://expo.dev/accounts/caioferreira21/projects/nova-alianca-saude-app/submissions/a492a389-7b32-465a-8418-b84bb993a870). O processamento da Apple, a disponibilização aos testadores e a instalação ainda não foram confirmados.
- A configuração interativa de assinatura terminou com sucesso após o responsável concluir o login e confirmar a criação do certificado e do perfil. Metadados consultados às 19:04 UTC confirmaram o pacote `br.com.novaalianca.saude`, certificado e perfil App Store na equipe `N959K7L5ND`; o perfil está ativo e ambos têm validade até 03/10/2027.
- O projeto usa HTTPS pelo sistema e Keychain por `expo-secure-store`, sem implementação própria de criptografia no cliente. Foi configurado `ITSAppUsesNonExemptEncryption: false`, conforme as [orientações do Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/#exempting-encryption-prompt) e da [Apple](https://developer.apple.com/documentation/security/complying-with-encryption-export-regulations); a configuração resolvida pelo Expo foi conferida antes do envio do código.
- Novo build iOS autorizado, com senha inicial e troca obrigatória: versão 1.0.0, número 3, ID `0b6221df-0b93-4d64-b2fc-68abec4d078e`, concluído no Expo em 03/10/2026 às 19:10:49 UTC. Estado **FINISHED**, sem erro. [Acompanhar no Expo](https://expo.dev/accounts/caioferreira21/projects/nova-alianca-saude-app/builds/0b6221df-0b93-4d64-b2fc-68abec4d078e). Não foi iniciado outro build Android.
- IPA baixado: `NovaAlianca-1.0.0-ios-v3.ipa`, 18.870.177 bytes. SHA-256: `d283812ca15dd66f83696ac2da114c2a900f2f6baa999851b2cf887a8335031a`. Integridade ZIP, pacote, versão, número do build, flag de criptografia e presença do perfil e dos recursos de assinatura foram conferidos no artefato. A validação criptográfica da assinatura não foi feita localmente; ainda falta o processamento e a validação da Apple.
- O responsável esclareceu que MOB 85 é sua cliente e que Nova Aliança tem CNPJ próprio **54.974.144/0001-78**. Em 03/10/2026 decidiu **utilizar a conta existente da MOB 85** para continuar a publicação. Manter essa conta e o cadastro atual; explicar de forma verdadeira a representação e a entidade prestadora nas informações para revisão. As [diretrizes da Apple](https://developer.apple.com/app-store/review/guidelines/), seção 5.1.1(ix), podem gerar exigência sobre a entidade publicadora de apps de saúde. A decisão de continuar nessa conta não confirma aprovação pela Apple nem autoriza atribuir à MOB 85 a prestação do serviço de saúde.
- Consulta somente leitura ao envio EAS às 22:13 UTC confirmou **FINISHED**, sem erro, destino Apple ID `6818701397`, conclusão às 20:00:26 UTC. A interface TestFlight e a CLI ainda não listaram compilação disponível. Evidência: `ios-submission-verification.json`. A ausência de build não foi tratada como instalação ou aprovação confirmada.
- A investigação posterior encontrou o e-mail da Apple recebido em 03/10/2026 às 17:01 (Brasil): o build **1.0.0 (3)** foi rejeitado no processamento com **ITMS-90683**, por ausência de **NSMotionUsageDescription**. O upload EAS concluído confirma o transporte, não a aceitação do binário pela Apple.
- Causa confirmada no código instalado: `expo-location` 57.0.20 inclui APIs CoreMotion no módulo iOS; a configuração `motionUsagePermission: false` removia a descrição exigida pela análise do binário. A configuração foi corrigida com um texto que informa que o aplicativo não solicita nem coleta atividade de movimento. A introspecção Expo confirmou a chave no Info.plist gerado, localização somente em primeiro plano e ausência de chamadas de atividade de movimento no código do app. Evidência: `ios-motion-config-verification.json`. Um novo build iOS está sendo preparado para substituir o build rejeitado, sem outro build Android.
- Build corretivo: versão **1.0.0 (4)**, ID `5083d8fe-95a8-420a-b5f1-275ad64105f6`, iniciado em 03/10/2026 às 22:25:51 UTC e concluído às 22:30:36 UTC. Estado **FINISHED**, sem erro. [Acompanhar no Expo](https://expo.dev/accounts/caioferreira21/projects/nova-alianca-saude-app/builds/5083d8fe-95a8-420a-b5f1-275ad64105f6). Assinatura existente mantida com `--freeze-credentials`.
- IPA corretivo baixado e conferido: `NovaAlianca-1.0.0-ios-v4.ipa`, 18.870.403 bytes, SHA-256 `035d486e96e7a739c31418726e93b11a8c11f90351fb9fb7a21eee3eae4916d4`. Integridade ZIP, pacote, versão, build, descrições de localização/movimento, ausência de localização em segundo plano, flag de criptografia e presença de recursos de assinatura conferidos diretamente no arquivo final. A validação criptográfica da assinatura permanece a cargo da Apple.
- Envio do build corretivo ao App Store Connect/TestFlight concluído pela CLI com código 0, usando a chave existente e sem parâmetro de changelog. [Envio EAS 8b138fb5-a937-4bba-928c-485eddb2b4e7](https://expo.dev/accounts/caioferreira21/projects/nova-alianca-saude-app/submissions/8b138fb5-a937-4bba-928c-485eddb2b4e7). Ainda falta confirmar o processamento da Apple; nenhum app foi enviado à revisão pública nesta operação.
- Consulta posterior oficial `eas submit:status` confirmou o build **1.0.0 (4)** com **processingState: VALID**, **internalState: READY_FOR_BETA_TESTING** e **externalState: READY_FOR_BETA_SUBMISSION**, associado ao envio e build corretivos. A Apple aceitou o processamento; isso não equivale a aprovação para publicação pública. Evidência: `testflight-status.json`. O grupo interno, a associação de testadores e a instalação ainda não foram concluídos.
- Conferência posterior da interface em 03/10/2026 encontrou o grupo **Nova Alianca - Teste interno** já criado. A janela de inclusão de testadores estava aberta, com apenas `caioalberto2104@gmail.com` selecionado e botão **Adicionar** habilitado. Nenhuma inclusão ou convite foi executado nesta conferência; confirmação de envio solicitada ao responsável. A existência do grupo foi constatada pela interface, sem atribuir sua criação a uma ação anterior do agente.
- A conferência seguinte encontrou a mensagem **1 tester foi adicionado a este grupo**, apenas `caioalberto2104@gmail.com` como **Convidado**, e a aba Compilações mostrou **1.0.0 (4) — Pronto para testar**. O fluxo já havia sido concluído na interface; o agente confirmou o estado, sem clicar em Adicionar e sem reenviar convite. O teste interno iOS está disponível; aceitação do convite e instalação em aparelho ainda não verificadas.
- Notas verdadeiras sobre a entidade publicadora e o serviço preparadas em `NOTAS_REVISAO_APPLE_RASCUNHO.md`. Não enviadas. Dados de demonstração e contato para revisão continuam pendentes.
- Depois do processamento do build: configurar testadores no TestFlight, validar o app em aparelhos, capturar telas reais e completar privacidade, classificação e informações para revisão.

## Workflows Expo

- Criados e validados com EAS CLI 24.10.0: `.eas/workflows/build-production.yml` e `.eas/workflows/build-and-submit-internal.yml` no projeto nativo. Ambos verificam TypeScript e lint antes dos builds Android/iOS.
- O segundo workflow inclui envio Android à faixa interna como rascunho e iOS ao App Store Connect/TestFlight, conforme os perfis existentes. Nenhum workflow foi executado nesta etapa; não há publicação pública automática configurada.
- A assinatura iOS e a chave de envio à Apple estão prontas. A consulta de metadados do Expo às 20:01 UTC confirmou a chave vinculada ao pacote iOS correto e a ausência de conta de serviço de envio no pacote Android correto `com.nova.alianca.saude`; o Android pode receber o AAB pela interface do Play Console. O repositório nativo local ainda não tem commit inicial; os workflows podem ser executados manualmente pela CLI, mas não há gatilho por push configurado.
- Cópias para revisão: `EXPO_BUILD_PRODUCTION.yml`, `EXPO_TESTES_LOJAS.yml` e `EAS_WORKFLOWS.md`.

## Visual nativo atualizado em 03/10/2026

- Login redesenhado conforme referência, tema azul escuro aplicado às telas e Minha conta movida para a última posição à direita.
- TypeScript, lint, bundles locais Android/iOS/web e configuração de indicadores brancos na barra de status passaram. Os 18 testes da interface local com dados fictícios passaram; capturas e limites documentados em `VALIDACAO_VISUAL_NATIVE_20261003.md`.
- Após autorização para subir as alterações, Android **1.0.0 (5)** e iOS **1.0.0 (6)** concluíram no Expo. IDs: `f3e68a34-f8a8-46c8-bdd4-a15ffa5f9bd6` e `2593e526-574d-42b3-9621-7f966a545495`. O primeiro pedido iOS (5) falhou por indisponibilidade do serviço; somente o iOS foi repetido, preservando o Android em andamento.
- AAB e IPA novos foram baixados e passaram na integridade ZIP e presença do tema no bundle real. O IPA confirmou modo Dark, barra de status LightContent, versão/pacote corretos e permissões necessárias. A assinatura criptográfica não foi validada localmente. Evidências: `NovaAlianca-1.0.0-v5.json` e `NovaAlianca-1.0.0-ios-v6.json`.
- iOS (6) enviado com sucesso ao App Store Connect pela chave já existente, solicitando associação ao grupo **Nova Alianca - Teste interno**. Envio `c384ddf9-b7bd-4978-a15b-db413d7cf2a9`; aguardando processamento da Apple e confirmação do grupo. Não há envio para revisão pública.
- Android (5): formulário de teste interno preparado na aba existente com nome **1.0.0 (5)** e notas do redesign. O controle Windows não conseguiu selecionar o arquivo no diálogo nativo; responsável solicitado a selecionar `NovaAlianca-1.0.0-v5.aab`. Upload, revisão e liberação ainda não confirmados.
- Instruções de revisão incluem a proibição de consultas reais/testes em produção Rapidoc. A API sandbox foi fornecida, mas acesso ao portal para a conta de demonstração ainda não foi configurado nem validado.

## Correção do login em 04/10/2026

- Logo original preservada, sem filtro branco. O layout desconta as margens transparentes do PNG, mantém sua proporção e adapta tamanhos e espaços à área útil da tela. Link de exclusão removido do login.
- Código atual passou em TypeScript e lint. Nove verificações locais passaram, incluindo sete tamanhos de tela com áreas seguras sem rolagem no login inicial. Evidências e limitações em `VALIDACAO_LOGIN_20261004.md`.
- Conferência da aba existente do TestFlight confirmou grupo **Nova Alianca - Teste interno**, com um tester e builds **1.0.0 (7), (6) e (4)** em testes. O build (7) e Android (6), iniciados antes desta última correção de enquadramento, não foram reutilizados como se contivessem a correção final.
- Builds corretivos iniciados: Android **1.0.0 (7)**, ID `e8085ae4-b28e-4f64-92e9-bf066202dbba`; iOS **1.0.0 (8)**, ID `9201f9df-f05d-4ca3-b11d-67c6f6928ea7`. Estado verificado após agendamento: **IN_PROGRESS**. Envio e disponibilização ainda pendentes nesta conferência.

## Decisões ainda necessárias

- Conta Apple escolhida: manter **MOB 85**, equipe **N959K7L5ND**, por decisão expressa do responsável. Permanecem pendentes as informações verdadeiras para revisão sobre a representação da Nova Aliança, CNPJ 54.974.144/0001-78, e eventual exigência da Apple.
- Público-alvo definido pelo responsável em 03/10/2026: **acesso direto a partir de 15 anos** no primeiro lançamento. Preencher as faixas etárias disponíveis nas lojas de acordo com essa decisão; a faixa do Google pode incluir 13–15 anos e não permite expressar a idade mínima 15 isoladamente. A classificação indicativa é uma avaliação de conteúdo separada.
- Conta de demonstração pronta; telefone oficial de suporte/revisão, se exigido nas lojas, ainda pendente. O responsável confirmou entrada no TestFlight em 03/10/2026; o login do app com a conta fictícia ainda não foi confirmado em aparelho físico.

Suporte confirmado pelo responsável: `suporte@novaaliancasaude.com.br`. URLs legais públicas: `https://novaaliancasaude.com.br/privacidade` e `https://novaaliancasaude.com.br/exclusao-de-conta`.
