# Prompt · fase 3 · Validação experimental

Execute a fase 3 da pesquisa do He4rt ID. Leia `docs/research/README.md` e `docs/research/3-step/README.md`. Siga as regras comuns de execução, revisão e commits. Retome do último registro e confira os insumos antes de alterar o estado da fase.

## Pergunta

Quais alternativas satisfazem os requisitos no ambiente do Sycorax e onde a evidência ainda é insuficiente?

## Preparação

1. Leia as conclusões das fases 1 e 2. Registre em `hypotheses.md` o vínculo REQ → IMPL → EXP, o resultado esperado, o critério de falha e qual decisão depende de cada teste. Aplique o mesmo critério às alternativas comparáveis.
2. Inspecione as fontes dos laboratórios preliminares antes de executá-los. Reproduza a combinação de crates com nonce e PKCE e a troca concorrente em memória. Compare versões, lockfiles e saídas. Se faltar material local, reconstrua o cenário a partir das APIs públicas e marque a diferença.
3. Trabalhe em `docs/research/3-step/experiments/<id>/`. Isole o Cargo workspace experimental, o banco e as portas do starter. Use dados sintéticos, processos locais e chaves descartáveis. Não altere os manifests, banco, configuração ou rotas da aplicação principal.
4. Documente o ambiente, origem das dependências, comandos de preparação, execução e limpeza. Preserve testes e lockfiles. Exclua credenciais, chaves privadas, tokens, dumps, artefatos de build e logs sem sanitização.

## Experimentos prioritários

Comece pela hipótese com maior capacidade de mudar a escolha. Se uma alternativa falhar em um requisito eliminatório, registre a causa antes de investir nos testes seguintes.

| Pergunta | Procedimento e observação esperada |
| --- | --- |
| O motor cabe no workspace? | Execute `cargo check`, `cargo test --locked` e Clippy. Separe resolução de dependências, compilação com o starter e funcionamento HTTP. |
| O login sobrevive ao MFA? | Com Playwright e cliente OIDC independente, inicie pelo produto, cadastre sem equipe e conclua o segundo fator. Verifique o retorno à tentativa correta após regenerar a sessão, inclusive com duas abas. |
| O ID preserva o isolamento? | Use dois clientes web com retornos e credenciais distintos. Confirme SSO, audiência, nonce e vínculo local por emissor e sujeito. Mude uma role local e confira que o outro produto mantém seus próprios privilégios. |
| A autorização é válida? | Cubra consentimento recusado, escopo indisponível, URI não cadastrada, verificador ausente ou incorreto, código expirado e audiência divergente. Compare respostas com as regras da fase 1. |
| A troca é atômica? | Execute dois processos com o mesmo PostgreSQL isolado. Sincronize duas tentativas de troca do mesmo código. Exija uma única emissão bem-sucedida e recusa de reutilização após reinício. Registre transações, repetições e resultado observado. |
| As chaves e sessões têm ciclo verificável? | Consuma Discovery e JWKS por HTTP. Teste rotação com tokens vigentes, nova autenticação, expiração, revogação, suspensão e saídas local e central. Meça o prazo real de acesso residual. |
| Há risco de dependência impeditivo? | Rode `cargo tree`, `cargo audit` e `cargo deny` conforme aplicável. Revise os alertas preliminares de rsa e chrono por versão, uso e manutenção. Diferencie alerta, impacto confirmado e risco pendente. |
| O provedor atende ao perfil declarado? | Execute os perfis aplicáveis da [suíte da OpenID Foundation](https://openid.net/certification/connect_op_testing/), começando por Basic OP e Config OP. Registre versão, configuração, falhas, avisos e itens pulados. Diferencie teste local de certificação oficial. |

## Registro e revisão

Inclua um README por experimento com hipótese, comandos, versão do ambiente, resultado esperado e observado, evidência sanitizada, limites e instruções para reprodução. Use cobertura de código apenas para localizar casos relevantes sem teste.

Em `results-matrix.md`, relacione os resultados aos requisitos.

| EXP | REQ e IMPL | Ambiente e versão | Esperado | Observado e evidência | Conclusão | Impacto da lacuna |
| --- | --- | --- | --- | --- | --- | --- |

Peça ao revisor que reexecute a prova decisiva sem aproveitar caches ou estado do teste original. Em `conclusions.md`, separe achados reproduzidos, limitações de ambiente e impedimentos reais. Se um teste não rodar, documente a causa e o comando que permitirá retomá-lo.

## Encerramento

Confira o critério de saída no README desta fase. Atualize o registro local e o índice geral. Entregue um resumo executivo com links para as evidências, incertezas restantes e a próxima ação. Se a solicitação era apenas para esta fase, encerre aqui.
