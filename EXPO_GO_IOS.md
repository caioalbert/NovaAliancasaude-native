# Teste no iPhone com Expo Go 58
Esta branch é exclusivamente para o teste da Rapidoc em homologação. Não use no TestFlight nem para publicar. Use Node 22.13+ ou Node 24.3+.

1. No **WHITELABEL**, use a branch `fix/rapidoc-sandbox-demo` com o banco autorizado para a conta demo e as três variáveis `RAPIDOC_SANDBOX_*` no ambiente **local do servidor**. Não copie token ou senha para o app. Inicie com `npm.cmd run dev:lan` depois de instalar as dependências. O preview do Vercel é protegido, por isso este teste usa a API na rede local.
2. No Windows, pegue o IPv4 da conexão Wi-Fi usando `ipconfig`. O iPhone e o PC precisam estar na mesma rede. Não use IP de VPN nem localhost no iPhone.
3. No checkout desta branch do app, rode no PowerShell:

   ```powershell
   npm.cmd ci
   $env:EXPO_PUBLIC_API_URL = 'http://192.168.1.5:3000' # Troque pelo IPv4 do PC
   npx.cmd expo login
   npx.cmd expo start --go --lan --clear
   ```

4. Use a mesma conta Expo no CLI e no Expo Go do iPhone. Autorize a Rede Local do Expo Go, se solicitado. Escaneie o QR exibido no terminal.
5. Entre com a **conta demo** → **Telemedicina / Consultas** → **Entrar na fila agora**. Deve aparecer o aviso de homologação. Continue apenas se for sandbox; teste câmera e microfone se o portal disponibilizar esses controles e feche a janela para retornar ao app. Não teste outros módulos nesta branch.

Sem a variável da API local, este checkout falha em vez de recorrer a produção. O cliente pede apenas `flow=sandbox` e recusa URL de produção. Se a fila não avançar sem um profissional de homologação, isso não comprova uma falha da câmera.
