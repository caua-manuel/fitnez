# Publicar os lembretes do Fitnez

## 1. Preparar o Worker

No PowerShell, a partir de `C:\Projeto-Treino`:

```powershell
Set-Location C:\Projeto-Treino\server
npm.cmd ci
npm.cmd run vapid
npm.cmd run wrangler -- login
```

O comando `vapid` mostra a chave pública e guarda o par em `server/.dev.vars`. Copie a linha exibida para usar no GitHub. Guarde o arquivo privado em local seguro e fora do Git. Se o arquivo já existe, o gerador para para preservar as chaves. Reuse o mesmo par ao atualizar o Worker.

## 2. Publicar e configurar o segredo

```powershell
npm.cmd run wrangler -- deploy
$vapidFitnez = [System.IO.File]::ReadAllText((Join-Path (Get-Location) '.dev.vars')).Trim()
$vapidFitnez.Substring(7, $vapidFitnez.Length - 8) | npm.cmd run wrangler -- secret put VAPID
Remove-Variable vapidFitnez
```

Na primeira publicação, aceite criar o subdomínio `workers.dev` se o Wrangler pedir. O primeiro comando cria também o armazenamento SQLite. O último comando do Wrangler salva o par inteiro em `VAPID` e atualiza o Worker. Anote a URL exibida no `deploy`, no formato `https://fitnez-push.SEUSUBDOMINIO.workers.dev`.

## 3. Ligar no GitHub Pages

Nas configurações do repositório, abra **Settings → Secrets and variables → Actions → Variables**. Crie `VITE_PUSH_URL` com a origem anotada, sem `/v1`, e `VITE_PUSH_PUBLIC_KEY` com a linha pública exibida em `npm.cmd run vapid`. Use apenas esses dois valores públicos no GitHub.

Em `.github/workflows/pages.yml`, logo abaixo de `VITE_BASE_PATH`, no `env` de `verificar-e-construir`, acrescente:

```yaml
      VITE_PUSH_URL: ${{ vars.VITE_PUSH_URL }}
      VITE_PUSH_PUBLIC_KEY: ${{ vars.VITE_PUSH_PUBLIC_KEY }}
```

Inclua a branch na `main` pelo seu fluxo normal. Rode a ação **Verificações e GitHub Pages** na `main` com a variável `PUBLICAR_PAGES` igual a `true`.

## 4. Testar no iPhone

1. Abra o Fitnez publicado no Safari. Use **Compartilhar → Adicionar à Tela de Início** e abra pelo ícone.
2. Em **Perfil → Notificações**, ligue **Treino do dia** e **Anotar a comida** e aceite a permissão.
3. Use **Enviar teste**. Confira se aparece **Lembretes ativados**.
4. Escolha horários próximos em passos de 15 minutos. Feche o Fitnez, bloqueie a tela e espere cada lembrete.
5. Toque no de treino e confirme que ele abre o Fitnez instalado no treino de hoje. Faça o mesmo com o de dieta e confirme que abre a Dieta. Confira o texto de descanso em um dia sem treino programado.
6. Com o Capi instalado junto, confira se o aviso tem a marca Fitnez e se o toque abre o app correto.
7. Reabra o Perfil, desligue os dois lembretes e confirme que o próximo horário passa sem aviso.

## 5. Desligar para todos

Remova ou esvazie `VITE_PUSH_URL` e `VITE_PUSH_PUBLIC_KEY` nas variáveis do GitHub e rode novamente a publicação do Pages. No PowerShell, confirme que sua conta e o Worker exibido são os do Fitnez:

```powershell
Set-Location C:\Projeto-Treino\server
npm.cmd run wrangler -- delete --name fitnez-push
```

Ao confirmar, o Worker e suas inscrições armazenadas serão removidos. A exclusão é definitiva.

[Documentação do Wrangler](https://developers.cloudflare.com/workers/wrangler/commands/workers/) · [Segredos do Worker](https://developers.cloudflare.com/workers/configuration/secrets/)
