# EXP-007 · Sycorax num banco PostgreSQL descartável

**Resultado em 21/12/2026.** A cópia do starter compilou o binário com os painéis app e admin. O PostgreSQL 17.12 recebeu as 14 migrations em banco vazio. Os 40 testes de conta passaram e uma segunda execução confirmou HTTP 200 em `/up`. O [conflito original com SQLite](../EXP-005/README.md) permanece se os dois drivers forem habilitados. Esta prova cobre a preparação da [primeira entrega](../../../4-step/implementation-plan.md).

| Testes existentes no painel app | Aprovados |
| --- | ---: |
| account_auth | 11 |
| account_profile | 7 |
| account_teams | 6 |
| account_two_factor | 16 |

## Reproduzir

Linux x86_64, Rust e Cargo 1.99.0, Laravel Rust 0.4.0, Docker local via socket Unix, Bash, Git, GNU tar, sed, coreutils, Python 3.11+, OpenSSL e cadeia de compilação do starter. O [script](host.sh) fixa o commit `ae2102fe64da187cb5f93f87ae76d155d08f6f23`, o digest da imagem e o SHA-256 do lockfile obtido ao remover SQLite. Para popular um cache Cargo vazio, execute `cargo fetch --locked` na raiz do starter antes do ensaio. A imagem pode ser baixada ao executar.

```bash
cd docs/research/3-step/experiments/EXP-007
bash host.sh
```

O script extrai a revisão com `git archive`. Na cópia, troca database-sqlite por database-postgres no manifesto e remove as duas substituições SQLite de [src/testing.rs](../../../../../src/testing.rs). A resolução offline remove dependências exclusivas de SQLite a partir do lock original. A compilação e os testes usam o lock resultante conferido. O Laravel lê o banco temporário e mantém `refresh_database()`. O script confirma por SQL que os testes criaram bancos numerados e que a tabela de usuários do banco de referência terminou vazia. Nenhum teste ou migration foi reescrito.

Os testes verificam o comportamento atual do starter, inclusive o encaminhamento para equipes. O fluxo de autorização iniciado pela Academy e a ativação obrigatória de MFA são alterações posteriores, fora dessa linha de base.

## Executar uma integração na cópia

O comando opcional após `bash host.sh` roda na raiz extraída, depois das migrations e dos testes. Recebe ambiente reduzido, sem herdar a configuração do banco do usuário. Use caminhos absolutos nos argumentos. Para repetir a verificação HTTP, use curl no comando abaixo.

```bash
bash host.sh bash -euc '
  "$HOST_BIN" > "$HOST_ROOT/server.log" 2>&1 &
  pid=$!
  trap "kill $pid; wait $pid || :" EXIT
  for _ in {1..30}; do
    kill -0 "$pid"
    if [[ "$(curl -s -o /dev/null -w "%{http_code}" "$APP_URL/up")" == 200 ]]; then
      echo "HTTP /up 200"
      exit 0
    fi
    sleep 0.2
  done
  exit 1'
```

| Variável no comando | Valor ou finalidade |
| --- | --- |
| `HOST_ROOT` | Raiz descartável. O diretório de trabalho inicial é esse. |
| `EXP_DIR` | Diretório EXP-007 da branch, para localizar código e scripts do laboratório. |
| `HOST_BIN` | Caminho do executável em `$CARGO_TARGET_DIR/debug/`, com o nome definido em `crates/server/Cargo.toml` da revisão testada. Rodar sem argumentos para servir HTTP. Se mudar a cópia, recompilar com `cargo build --locked -p server` antes de iniciar. |
| `SERVER_HOST`, `SERVER_PORT`, `APP_URL` | Loopback 127.0.0.1, porta local escolhida na execução e origem HTTP localhost nessa porta. A escolha da porta não a reserva. Se houver colisão, repetir. Para servir outra origem de teste, ajustar APP_URL no comando. |
| `DB_CONNECTION`, `DATABASE_URL`, `APP_KEY` | postgres, URL de loopback do banco migrado e chave temporária. Usar apenas dados sintéticos. Banco local sem TLS e custo reduzido de hashing. Nunca imprimir as variáveis. |

O comando adicional deve encerrar os próprios processos. Ao sair, o script remove o contêiner, volumes e cópia temporária. Docker e Cargo mantêm seus caches usuais. Para desenvolvimento, definir `HE4RT_TARGET_DIR` antes de chamar o script permite manter o build em um diretório dedicado e reutilizá-lo entre rodadas sequenciais. Após uma rodada completa bem-sucedida, `HE4RT_SKIP_TESTS=1` omite os testes de conta nas repetições. O script continua criando um derivado e um banco novos a cada chamada.
