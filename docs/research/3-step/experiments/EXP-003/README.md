# EXP-003 · dois produtos e uma conta

[Hipótese](../../hypotheses.md) · [IMPL-001](../../../2-step/implementations/authkestra.md) · [HOST](../../../2-step/implementations/sycorax.md)

**Resultado parcial.** O navegador completou o fluxo com dois clientes OIDC e um provedor de laboratório. A retomada após MFA real permanece em aberto. Os dois ensaios abaixo testam partes diferentes do caminho que o piloto precisa percorrer em uma única execução.

## Reprodução em 21/12/2026

Linux x86_64, Rust 1.99, OpenSSL 4.1.1, Node 26.13.1, npm 11.20.0, Chromium 159. Deixe as portas locais 19443, 19101 e 19102 livres. Confira os pré-requisitos de [cache offline do starter](host/README.md).

```bash
cd docs/research/3-step/experiments/EXP-003
(cd rp && npm ci --ignore-scripts --no-fund --no-audit)
cargo clippy --locked -- -D warnings
env -u CARGO_TARGET_DIR bash run.sh
bash host/run.sh
```

O [script](run.sh) cria certificado local, duas chaves descartáveis e build temporário. O [controlador HTTPS](harness.mjs) fecha os processos e gera segredos por execução. O script remove o temporário ao sair. Clippy e npm deixam apenas caches, target e rp/node_modules locais. Os callbacks HTTP em loopback e a exceção de certificado do Chromium são exclusivos do ensaio.

## Evidência e fronteiras

- **Motor.** [Worker](src/main.rs) com authkestra-op 0.16.1 em memória. Discovery anuncia apenas client_secret_basic e ajusta claims_supported como no [EXP-006](../EXP-006/README.md). O frontend HTTPS encaminha requisições para os handlers Rust via pipes. A troca com PKCE válido funciona. O verificador adulterado falha.
- **Clientes.** Os [dois RPs](rp/README.md) usam openid-client e jose. O teste passou com duas abas e transações distintas, validação de state, assinatura por JWKS, nonce, audiência, UserInfo mínimo e permissões independentes. Os controles negativos detectaram state, nonce e audiência divergentes. O segundo produto aproveitou a sessão central. Encerrar essa sessão impediu novo login silencioso e preservou as sessões locais.
- **Simulação.** O controlador confere a URI, vincula cada tentativa de 90 s ao navegador, simula cadastro e MFA por botões, troca o cookie e decide recusa e login_required. Assim é possível verificar os efeitos nos RPs. Essas decisões ainda precisam ser exercitadas no painel real com expiração, troca de conta e duas abas.
- **Aplicação.** Os [33 testes do Sycorax](host/README.md) passaram. O cadastro cria uma conta sem equipe. A conclusão de TOTP retorna a /app, que exige criar equipe. Isso refuta a reutilização direta do fluxo atual. O critério de REQ-001/002 exige voltar à tentativa correta somente depois da autenticação completa, sem depender de equipes.
