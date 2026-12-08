# GitFlow mobile | Nova Aliança Saúde

| Branch | Como usar | Pipeline |
|---|---|---|
| `feature/<tema>` | Sai de `dev`; volta por PR | Testes, TypeScript e lint |
| `fix/<tema>` | Correção comum sai de `dev`; hotfix sai de `prod` | Mesma validação |
| `dev` | Integração contínua, sem upload às lojas | CI e etapa “Pronto para teste no Expo Go” |
| `release/<versão>` | Opcional: congela várias mudanças de `dev`; hotfix: nasce do fix baseado em `prod` | CI e teste do candidato |
| `homo` | PR de `dev` ou `release/*`, com teste físico registrado | Após aprovação no GitHub, iOS → TestFlight, Android → faixa de teste interno |
| `prod` | PR de `homo` **com merge commit**, após aprovação física | Após aprovação no GitHub, reaproveita os binários homologados: App Review e produção no Google Play |

Fluxo comum: `feature/*` ou `fix/*` → `dev` → `homo` → `prod`. Use `release/*` entre `dev` e `homo` só quando quiser congelar um conjunto de mudanças. Não faça push direto em `homo` ou `prod`. O merge só enfileira a etapa: em **Actions → execução → Review deployments → Approve and deploy**, aprove primeiro `homologacao` e, após validar no TestFlight e Play interno, aprove `production` na sua execução separada. Hotfix: mantenha as mudanças ainda não homologadas fora da release. Se houver divergência em `homo`, não promova até reconciliar o conteúdo. Depois de publicar, traga `prod` de volta para `dev` por PR.

## Testar no iPhone antes de homologar

O GitHub Actions hospedado encerra o servidor Metro quando o job acaba. Não publicamos um QR de Metro que nasce expirado; o QR sai no terminal local. A etapa “Pronto para teste no Expo Go” só fica verde em `dev` depois dos testes automatizados. Abra o resumo do job e teste o SHA indicado. No WSL, execute os comandos do resumo em um checkout limpo ou worktree separado:

```bash
npm ci
npx expo start --go --lan
# Se o iPhone não alcançar o Metro pela LAN:
npx expo start --go --tunnel
```

Use o Expo Go com SDK compatível. Não mude o SDK da release só para rodar no Expo Go. Se o SDK instalado no iPhone não for compatível, registre “teste físico pendente” no PR e use um build de desenvolvimento compatível ou o TestFlight de homologação. Não há branch permanente de Expo. Registre no PR o SHA, aparelho e resultado, inclusive conta demo, login, card único e a abertura da telemedicina no app. Não entre em fila de atendimento real durante teste. Se mudar o código, valide novamente.

## URLs, ambientes e publicação

- Desenvolvimento local: `.env.local` ignorado no Git pode usar a API de teste, sem segredos Rapidoc no app.
- **TestFlight e Play interno:** o mesmo binário promovido para produção deve usar `https://novaaliancasaude.com.br` desde a homologação. O backend decide Rapidoc sandbox para demo e ambiente real para beneficiário elegível; não use uma URL efêmera de Vercel no binário.
- A validação por ambiente exige os revisores de `homologacao` e `production`. Não aprove produção antes de conferir os dois binários em teste.
- A pipeline encontra uma execução bem-sucedida de `homo` cuja árvore é idêntica à de `prod` e cujo commit é ancestral. Não use squash/rebase de `homo` → `prod`. O manifesto expira em 30 dias; se necessário, rode nova homologação. Não há rebuild em `prod`.
- O envio iOS para App Review não significa publicado; a Apple precisa aprovar. Mantém lançamento automático após aprovação. As plataformas não são uma transação: monitore o resultado de ambas.
- Secrets de produção: `PLAY_SERVICE_ACCOUNT_JSON`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`. `EXPO_TOKEN` para homologação. Nunca guardar valores no repositório.
- Confira a pendência da diretriz 2.1 na Apple antes de aprovar a primeira promoção. A pipeline não cria a gravação nem responde à equipe de revisão.
