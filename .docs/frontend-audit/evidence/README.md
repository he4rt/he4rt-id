# Caderno de teste

**Base da revisão** — `931bd17`, 26 de dezembro de 2026. A execução foi feita com builds locais, Chromium 161.0.8219.4 via Playwright, axe-core 4.14.1 e SQLite temporário. Nenhuma consulta de produção ou medida de frequência de usuários. Os dados são inventados. Os totais da massa inicial descrevem a sessão medida. Testes de escrita e cadastro usaram bases ou sessões à parte.

## Como repetir

1. Use o checkout da revisão em diretório isolado, com as dependências do projeto. Execute `cargo build --locked -p server`, `npm run design:check` e `npm run build`. Trabalhe sem o marcador de Vite dev. O diretório servido precisa de `public/build` e dos arquivos estáticos.
2. Use um diretório temporário por instância. Defina chave aleatória por instância, ambiente local sem debug, APP_URL de loopback com porta exclusiva, mesmo SERVER_PORT, SERVER_HOST 127.0.0.1, DB_CONNECTION sqlite e DATABASE_URL de arquivo novo (`mode=rwc&journal_mode=wal`). Use SESSION_DRIVER, CACHE_STORE e FEATURE_STORE em database, QUEUE_CONNECTION sync, MAIL_MAILER log e INERTIA_SSR false. Execute o binário compilado com `migrate`, `route:list` e depois sem argumentos para servir. A [saída de rotas](routes.txt) registra o binário compilado. Os testes de integração usam [a mesma estratégia](../../../tests/browser/identity.mjs).
3. Levante ID local com HE4RT_ID=true, HE4RT_ID_LOCAL_PASSWORD_ONLY=true para o teste de escala. Repita login e ações de segurança em instância com HE4RT_ID_LOCAL_PASSWORD_ONLY=false. Use HE4RT_ID=false para o starter. Navegue em contextos separados por perfil e modo. Não reutilize login de produção nem transporte cookies para os relatórios.
4. Para a escala, crie administrador, membro e conta vazia, depois complete 500 contas incluindo 38 suspensas. Use 160 apps, 100 ativos, 20 pendentes, 20 rejeitados e 20 desativados. O membro 2 possui IDs de 1 a 20, inclusive app 1 ativo público, 2 teste, 3 desativado, 4 recusado, 8 em análise. Associe os outros a publicadores independentes. Autorize para o membro os 88 ativos restantes. Gere 3.000 eventos, 333 do membro 2, e 1.000 operações de aprovação para exercitar consulta e paginação. Os logs são massas de leitura, sem garantia de sequência causal entre eventos. Para o starter, use 37 equipes e 40 mensagens de teste. Alterne listas cheias e vazias.
5. Refaça os percursos dos relatórios, com `tests/browser/identity.mjs` e [o teste Laravel](../../../tests/browser/laravel.mjs) como referência. Para Chromium, use as quatro janelas abaixo, espere o conteúdo do app, `document.fonts.ready` e estabilização após redimensionar. Escolha o tema real de docs. O ID usa escuro e o starter usa claro nesta revisão. Verifique erros e navegação por teclado mesmo quando os testes automatizados passarem.
6. Compare pela combinação de perfil, caminho e largura, e não por ID transitório de elemento gerado pelo React. Registre nova revisão e resultados separadamente para preservar esta referência. Descarte bancos, chaves, logs de recuperação e estados do navegador ao terminar.

## O que cada arquivo mede

- [browser.ndjson](browser.ndjson) contém um objeto JSON por linha. Cada cenário foi observado em 390×844, 768×1024, 1024×768 e 1440×900 CSS px. `height` é altura do documento. `overflow` é a largura rolável menos a largura da janela. `dom` conta os elementos no momento da análise. `links` e `controls` contam elementos existentes, inclusive os ocultos. O código HTTP é o da resposta final. `violations` agrupa regra, quantidade e primeiro seletor. `incomplete` pede inspeção manual.
- Os perfis `guest`, `empty`, `member`, `admin` e `mfa` cobrem visitante do ID, membro sem apps, membro com 88 autorizações, administrador e inscrição de segundo fator. `starter`, `op` e `visitor` são administrador, membro com equipe e visitante do starter. `light` e `dark` designam os temas de docs. As tentativas que caíram em login por falta de sessão foram substituídas por visitas autenticadas. O retorno inesperado à senha foi reproduzido e registrado separadamente em USR-03.
- [costs.json](costs.json) contém cinco amostras após um aquecimento por rota. `fresh` é uma sessão nova do mesmo membro com volume. `payloadBytes` mede bytes UTF-8 de `script[data-page]`, antes da compressão de transporte. `documentBytes` é decodedBodySize. `fcp` é o primeiro conteúdo pintado no carregamento do documento. `tabsToMcp` foi medido uma vez por estado da conta ao fim de cinco carregamentos. Veja [custos](../task-analysis.md).
- [member-observations.txt](member-observations.txt), [admin-tarefas.json](admin-tarefas.json), [dev-aplicacoes.json](dev-aplicacoes.json) e [ia-links.json](ia-links.json) registram percursos e condições que não cabem em uma captura. [dev-guias.json](dev-guias.json) registra os títulos e o resultado das buscas.
- Os arquivos com prefixos `a11y-` e `design-` complementam as análises de [acessibilidade](../accessibility.md) e [design](../design-system.md). A experiência com CSS injetado e a simulação de homônimos só afetam o navegador do teste.

## Recontagem independente

A partir desta pasta, o trecho abaixo confere o desenho da amostra e sinaliza quais resultados exigem triagem. Cada regra pode reaparecer em muitas resoluções.

```python
import collections
import json
from pathlib import Path

rows = [json.loads(line) for line in Path("browser.ndjson").read_text().splitlines()]
cases = {(row["role"], row["path"], row["width"]) for row in rows}
assert len(cases) == len(rows) == 348
assert collections.Counter(r["width"] for r in rows) == {390: 87, 768: 87, 1024: 87, 1440: 87}
print("Overflow", sum(r["overflow"] > 0 for r in rows))
print("Com alertas", sum(bool(r["violations"]) for r in rows))
counts = collections.Counter()
for row in rows:
    for issue in row["violations"]:
        counts[issue["rule"]] += issue["count"]
print(counts)
```

A amostra cobre navegação e estados selecionados. Não houve teste com pessoas, leitor de tela físico, Safari, Firefox, rede móvel ou dispositivos reais. As medidas locais não permitem estimar abandono, satisfação ou latência de produção. O caderno descreve os dados e os passos. A geração específica das massas e as inspeções exploratórias foram feitas fora da suíte permanente.
