# EXP-003 · Cadastro e segundo fator no Sycorax

**Resultado parcial para [REQ-001 e REQ-002](../../../../1-step/requirements-matrix.md).** A conta existe sem equipe. O fluxo atual conduz a pessoa à criação de equipe, inclusive depois do segundo fator. Os 33 testes passaram porque verificam o comportamento atual do [HOST](../../../../2-step/implementations/sycorax.md).

## Hipótese e resultado

Se o fluxo atual servisse ao He4rt ID sem adaptação, o cadastro direto abriria a central sem exigir equipe. Um cadastro iniciado pelo produto retomaria apenas a tentativa validada depois da autenticação completa.

| Evidência executada | Observação |
| --- | --- |
| [Cadastro e sessão](../../../../../../crates/panels/panel-app/tests/account_auth.rs#L41) | `POST /register` autentica e aponta para `/app/teams/create`. A página recebe zero equipes e nenhuma equipe selecionada. |
| [Cadastro com segundo fator obrigatório](../../../../../../crates/panels/panel-app/tests/account_two_factor.rs#L529) | Antes da prova, abrir o formulário ou tentar criar equipe redireciona para o segundo fator. O banco contém zero equipes. Depois da prova TOTP, o JSON indica `/app`. Com os cookies da nova resposta, `GET /app` redireciona para `/app/teams/create`. |
| [Primeira equipe](../../../../../../crates/panels/panel-app/tests/account_teams.rs#L48) | Criar a primeira equipe a seleciona e libera a página inicial do painel. |

A inspeção explica o desvio. [O login por senha](../../../../../../crates/panels/panel-app/src/features/account/auth/handlers/sessions.rs#L20) usa `Redirect::intended` quando dispensa MFA. Já [a conclusão de MFA](../../../../../../crates/panels/panel-app/src/shared/two_factor.rs#L92) regenera a sessão, registra a prova e devolve o destino fixo `/app`. O teste confirma o destino e o acesso com os cookies da resposta. A chamada para regenerar a sessão foi identificada no código, sem comparação dos identificadores no teste.

**Decisão para o piloto.** Separar o destino da central do fluxo de equipes do painel. Quando houver autorização em andamento, recuperar a tentativa pelo identificador interno e conferir sua associação à sessão e à conta após a prova. Ainda falta iniciar dois pedidos OIDC com clientes distintos em duas abas e confirmar que nenhum código sai antes da prova e que concluir a primeira tentativa preserva os dois destinos. Estas suítes exercitam o painel em processo, sem navegador, cliente OIDC ou emissão de códigos.

## Reprodução

Linux x86_64, Rust 1.99.0, Laravel Rust 0.4.0. O [script](run.sh) extrai o commit `8c6790cf92895c27dca6522e22971f305c22d94a` com `git archive` e usa os testes e o `Cargo.lock` desse commit. Requer Bash, Git, tar, a cadeia de compilação do starter e dependências disponíveis no cache do Cargo. Para preparar um cache vazio, execute `cargo fetch --locked` em uma cópia temporária do mesmo commit com acesso à rede. Na raiz do repositório, rode

```bash
bash docs/research/3-step/experiments/EXP-003/host/run.sh
```

O script inicia o Cargo sem variáveis da aplicação, em modo offline e com diretório de compilação próprio. O [bootstrap dos testes](../../../../../../crates/panels/panel-app/tests/common/mod.rs) registra o painel e a [configuração de teste](../../../../../../src/testing.rs) reinicializa o SQLite em memória, usa sessões em memória e fila síncrona. Os testes usam dados sintéticos. A saída do script remove a cópia e os artefatos temporários.

| Suíte em 21/12/2026 | Aprovados | Falhas | Ignorados |
| --- | ---: | ---: | ---: |
| `account_auth` | 11 | 0 | 0 |
| `account_two_factor` | 16 | 0 | 0 |
| `account_teams` | 6 | 0 | 0 |
