# Nova Aliança Saúde — situação em 29/09/2026

## Confirmado
- Pacote: com.nova.alianca.saude; app em rascunho no Google Play.
- Salvas no Play Console: sem anúncios, não governamental, sem ID de publicidade e sem recursos financeiros.
- E-mail oficial informado: suporte@novaaliancasaude.com.br.
- Privacidade e exclusão publicadas, com HTTP 200 e e-mail correto:
  https://novaaliancasaude.com.br/privacidade
  https://novaaliancasaude.com.br/exclusao-de-conta
- PR das páginas publicado e integrado: https://github.com/caioalbert/WHITELABEL/pull/1

## Ajustes no app
- Corrigido MainApplication.kt para a API atual do Expo; removida referência a ReactNativeHostWrapper que causava falha de compilação.
- Links legais disponíveis antes do login.
- Sessão só é persistida após validação do cadastro; falhas limpam sessão parcial.
- Cadastro inativo retorna mensagem específica.
- E-mail de suporte atualizado e envio EAS configurado como rascunho.
- TypeScript, lint direcionado, bundle Android/Hermes e cinco cenários de autenticação passaram.

## AAB
Build concluído com sucesso (FINISHED). AAB baixado e integridade ZIP verificada. Arquivo: NovaAlianca-1.0.0-v2.aab.
Pacote com.nova.alianca.saude, versão 1.0.0, versionCode remoto 2.
https://expo.dev/accounts/caioferreira21/projects/nova-alianca-saude-app/builds/67e2b25e-de6b-4f86-beef-2166e854f53b
AAB enviado, aceito pelo Google Play e salvo no rascunho de teste interno v1. Console confirmou versão 2 (1.0.0), Android 24 ou superior e SDK de destino 36. Teste interno permanece sem distribuição; não houve publicação.

## Pendências concretas
- Salvar declaração de saúde preparada e link de privacidade: aguardando confirmação dos formulários.
- Completar Segurança dos dados, classificação, público-alvo e ficha da loja.
- Decidir o acesso direto de adolescentes; não declarar uso exclusivo por adultos para acelerar aprovação.
- Conta atual é pessoal: verificar/converter para organização para distribuição do app de saúde.
- Criar conta de demonstração sem dados reais e produzir capturas reais do app.
- Substituir autenticação previsível por CPF + quatro primeiros dígitos do CPF, ainda presente no backend.
- Confirmar telefone público, se for usado.
- Validar instalação do AAB antes do teste externo.


