# EXP-002 · consumo de código entre processos PostgreSQL

[Hipótese](../../hypotheses.md) · [IMPL-001](../../../2-step/implementations/authkestra.md) · [REQ-006 e REQ-008 a REQ-011](../../../1-step/requirements-matrix.md)

**Resultado observado em 21/12/2026.** Uma única emissão em cada uma das cinco disputas. O reinício preservou a recusa de reuso. O access token da primeira emissão continuou aceito em UserInfo depois da repetição. Uma promessa de revogação imediata exige outro controle verificável.

## Reproduzir

Use Linux com Docker local via socket Unix, Python 3, Cargo, OpenSSL e ferramentas de compilação Rust. Ambiente observado com Docker 29.10.1, Python 3.14.10, Rust 1.99, OpenSSL 4.1.1 e PostgreSQL 17.12. O [orquestrador](run.py) fixa o digest da imagem oficial postgres e o [lockfile](Cargo.lock) fixa as dependências Rust. A primeira execução pode baixar pacotes e a imagem.

```bash
cd docs/research/3-step/experiments/EXP-002
env -u CARGO_TARGET_DIR python3 run.py
```

O ensaio usa somente a biblioteca padrão do Python. Sem `CARGO_TARGET_DIR`, a compilação ocorre em diretório temporário removido ao sair. O script cria seu próprio banco em porta aleatória de `127.0.0.1`, gera credenciais e chave descartáveis e remove o contêiner com seus volumes em `finally`. O PostgreSQL do ensaio usa conexão local sem TLS. Não configure dados ou credenciais reais. O [worker](src/main.rs) usa pipes privados para trocar os dados da fixture. Execute sempre pelo orquestrador, que restringe a saída do terminal ao resumo. Código de saída zero indica que todas as asserções passaram.

## Método

1. Criar o esquema da biblioteca por `SqlxOpStore<Postgres>::migrate`. Inserir um RP confidencial com callback exato, escopo openid, grant authorization_code e autenticação client_secret_basic. O cliente recebe um segredo aleatório e o banco só recebe seu hash.
2. Emitir um código por `handle_authorize` com nonce e PKCE S256. A validade normal do código é de 90 segundos. Os access tokens valem 300 segundos.
3. Um processo auxiliar retém a linha do código por `SELECT ... FOR UPDATE` em transação própria. Dois processos independentes abrem seus pools e chamam `handle_token`. Cada um usa o caminho de autocommit do adaptador. A barreira só libera a linha após observar as duas sessões aguardando lock no [UPDATE condicional](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-store-sqlx/src/lib.rs#L1076) em `pg_stat_activity`. Sem duas sessões concorrentes, o teste falha.
4. Verificar o ID token emitido com o gerenciador da biblioteca, incluindo emissor, audiência, assinatura, nonce e sujeito. Uma audiência diferente deve falhar. Consultar UserInfo em um processo novo após a disputa.
5. Repetir cinco vezes com códigos distintos. Reiniciar o contêiner, manter os dados e testar o último código e access token com novos workers. Conservar a mesma chave de assinatura durante todo o ensaio.
6. Para cada controle negativo emitir outro código. Após erro de verifier, retorno ou senha do cliente, tentar novamente com a entrada correta. Para expiração usar um segundo de validade e aguardar 1,3 segundo.

## Evidências sanitizadas

| Condição | Esperado | Observado |
| --- | --- | --- |
| Dois processos trocam o mesmo código | Uma emissão e um invalid_grant em cada rodada | 5 emissões e 5 recusas em 5 rodadas |
| Código reapresentado após reinício | Sem nova emissão | invalid_grant |
| Token anterior ao reuso | Medir se ainda permite acesso | UserInfo aceitou o sujeito nas 5 rodadas e após reinício |
| Verifier ausente ou incorreto, URI divergente | Troca recusada | invalid_grant nos três casos e nova recusa com entrada correta |
| Código vencido | Sem emissão | invalid_grant |
| Segredo de cliente incorreto | Sem emissão | invalid_client e sucesso com segredo correto no mesmo código |

`cargo build --locked`, `cargo fmt --check` e `cargo clippy --locked -- -D warnings` passaram. O teste comportamental é `run.py`. Para repetir apenas os comandos Cargo, defina `CARGO_TARGET_DIR` em diretório temporário fora do repositório.

**Interpretação.** O adaptador confirma o uso único no cenário observado. O [handler](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/token.rs#L1149) consome o código antes de conferir a URI e o verifier. Uma falha nessa etapa requer iniciar outra autorização. A [RFC 6749 §4.1.2](https://www.rfc-editor.org/rfc/rfc6749.html#section-4.1.2) separa a obrigação de recusar o código repetido da recomendação de revogar tokens derivados quando possível.

**Limites.** Um banco, um cliente registrado e identidade sintética já autenticada. O teste não cobre failover entre bancos, perda de resposta durante emissão, transação externa do Sycorax, caminhos HTTP, outro cliente autenticado ou intervenção administrativa. As cinco repetições não medem capacidade de carga nem garantem todos os cenários de concorrência.
