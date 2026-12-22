# Prompt · fase 2 · Análise das implementações

Execute a fase 2 da pesquisa do He4rt ID. Leia `docs/research/README.md` e `docs/research/2-step/README.md`. Siga as regras comuns de execução, revisão e commits. Retome do último registro e confira os insumos antes de alterar o estado da fase.

## Pergunta

Que parte do provedor é utilizável por API pública e que parte a He4rt precisaria escrever, operar e manter?

## Seleção e fontes

1. Leia os resultados em `docs/research/1-step/`. Converta os requisitos em uma lista de verificação comum. Compare o mesmo fluxo de código com PKCE para dois clientes web em todas as alternativas.
2. Registre em `repositories.md` as versões de referência e as versões avaliadas. Identifique repositório, tag, SHA, data, pacote publicado, licença, versão mínima de Rust, features e dependências relevantes. Reconcilie diferenças entre o pacote publicado e a branch principal.
3. Investigue primeiro os três caminhos da tabela. Os números identificam a exploração preliminar. Confira se as revisões continuam adequadas antes de adotá-las.

| Caminho | Ponto de partida | Pergunta decisiva |
| --- | --- | --- |
| Provedor embarcado | [Authkestra](https://github.com/Authkestra/authkestra), `authkestra-op 0.16.1` | Os handlers e o contrato OpStore permitem preservar conta, consentimento e persistência do Sycorax? |
| Bibliotecas combinadas | [oxide-auth](https://github.com/197g/oxide-auth) 0.6.1, oxide-auth-async 0.2.1, [openidconnect](https://github.com/ramosbugs/openidconnect-rs) 4.1.0 e [oauth2](https://github.com/ramosbugs/oauth2-rs) 5.0.0 | A troca mantém o contexto da autenticação até a resposta tipada sem depender de APIs privadas? |
| Serviço separado | [Ory Hydra](https://github.com/ory/hydra) | Que responsabilidades permanecem no Rust e quais custos adicionais aparecem na operação e na migração? |

Consulte [rust-oidc-provider](https://github.com/bruno-ortiz/rust-oidc-provider), [NazoAuth](https://github.com/nazozero/NazoAuth) e [Rauthy](https://github.com/sebadob/rauthy) para esclarecer lacunas concretas. Documente a razão de aprofundar ou descartar cada alternativa. Evite ampliar o catálogo sem uma pergunta capaz de mudar a escolha.

## Inspeção por componente

- Em um checkout isolado, siga a chamada desde a solicitação até a emissão. Use `rg`, rust-analyzer, `git log`, `git blame` e `git show` para localizar decisões e mudanças relevantes. Desenhe em Mermaid o percurso do código, do nonce e do consentimento.
- Para cada finalista, crie uma ficha em `implementations/`. Inclua contratos públicos, tipos privados, persistência, erros, dependências obrigatórias, testes positivos e negativos, limites de integração e histórico de manutenção.
- Examine `Cargo.toml`, lockfiles e features com `cargo metadata` e `cargo tree`. Compare com a revisão atual do Sycorax. Confira licenças, avisos, autoria e obrigações para uso como dependência e para redistribuição de código adaptado.
- Diferencie provas do lado cliente e do lado provedor. Confira se registros de conformidade cobrem a versão e o perfil estudados. Verifique o que o exemplo em memória deixa para o integrador.
- Localize os pontos do starter que decidem cadastro, equipe, verificação de e-mail, passkeys, segundo fator e retorno pós-login. Confira o significado de cada middleware pelo código. Registre o impacto em HTTP, dados e direção das dependências.

## Matriz de reaproveitamento

Em `reuse-matrix.md`, use uma linha por componente e requisito.

| ID | REQ | Projeto e revisão | Arquivo e símbolo | Teste upstream | Cobertura e lacuna | Dependências e licença | Estratégia e custo de manutenção |
| --- | --- | --- | --- | --- | --- | --- | --- |

Classifique o reaproveitamento em dependência direta, adaptador, contribuição upstream, fork, incorporação seletiva, implementação independente, referência ou descarte. Explique o que tornaria necessário mudar de estratégia. Não copie código ou testes de terceiros para a aplicação.

## Revisão e passagem para a fase 3

Peça ao revisor que rastreie o candidato preferido pelo caminho de erro e identifique a responsabilidade de manutenção mais subestimada. Em `conclusions.md`, registre divergências, descartes e uma lista priorizada de hipóteses. Para cada hipótese, indique qual resultado mudaria a escolha.

## Encerramento

Confira o critério de saída no README desta fase. Atualize o registro local e o índice geral. Entregue um resumo executivo com links para as evidências, incertezas restantes e a próxima ação. Se a solicitação era apenas para esta fase, encerre aqui.
