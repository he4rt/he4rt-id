# EXP-006 · Compatibilidade com Basic OP

**21/12/2026 · O plano completo exige comportamentos incompatíveis com o piloto.** A suíte pode ser iniciada para diagnóstico, mas dois casos positivos pressupõem requisições que o piloto recusa. A análise abaixo combina a leitura da revisão `bddc2777b6e2234632313d137fe2608ac716c5f2` com testes locais dos handlers da [EXP-003](../EXP-003/src/main.rs). O plano Basic OP não foi executado. O resultado oficial permanece em aberto. A execução de [Config OP](README.md) cobre somente Discovery e JWKS.

## Onde os perfis divergem

1. **Autorização sem PKCE.** O [plano](https://gitlab.com/openid/conformance-suite/-/blob/bddc2777b6e2234632313d137fe2608ac716c5f2/src/main/java/net/openid/conformance/openid/OIDCCBasicTestPlan.java#L29-40) seleciona `oidcc-server` com `code` e `client_secret_basic`. [OIDCCServerTest](https://gitlab.com/openid/conformance-suite/-/blob/bddc2777b6e2234632313d137fe2608ac716c5f2/src/main/java/net/openid/conformance/openid/OIDCCServerTest.java#L21) herda a [sequência padrão](https://gitlab.com/openid/conformance-suite/-/blob/bddc2777b6e2234632313d137fe2608ac716c5f2/src/main/java/net/openid/conformance/openid/AbstractOIDCCServerTest.java#L513-545). Aos [campos do cliente](https://gitlab.com/openid/conformance-suite/-/blob/bddc2777b6e2234632313d137fe2608ac716c5f2/src/main/java/net/openid/conformance/condition/client/CreateAuthorizationEndpointRequestFromClientInformation.java#L29-41) ela acrescenta estado, nonce e tipo de resposta, sem desafio. O [teste específico de PKCE](https://gitlab.com/openid/conformance-suite/-/blob/bddc2777b6e2234632313d137fe2608ac716c5f2/src/main/java/net/openid/conformance/openid/OIDCCEnsureRequestWithValidPkceSucceeds.java#L18-26) acrescenta desafio e verificador apenas naquele módulo. Em authkestra-op 0.16.1, [handle_authorize](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/authorize.rs#L249-L259) exige desafio e S256. Cadastrar outro cliente com `require_pkce=false` não remove essa verificação.
2. **Autenticação no formulário.** O [plano troca a variante](https://gitlab.com/openid/conformance-suite/-/blob/bddc2777b6e2234632313d137fe2608ac716c5f2/src/main/java/net/openid/conformance/openid/OIDCCBasicTestPlan.java#L83-91) para `client_secret_post`. Em cadastro estático, [oidcc-server-client-secret-post](https://gitlab.com/openid/conformance-suite/-/blob/bddc2777b6e2234632313d137fe2608ac716c5f2/src/main/java/net/openid/conformance/openid/OIDCCServerTestClientSecretPost.java#L15-31) seleciona credenciais próprias para [envio no corpo](https://gitlab.com/openid/conformance-suite/-/blob/bddc2777b6e2234632313d137fe2608ac716c5f2/src/main/java/net/openid/conformance/openid/AbstractOIDCCServerTest.java#L321-326). A [OpenID Foundation](https://openid.net/certification/connect_op_testing/) orienta usar dois clientes Basic e um cliente com suporte a POST, que pode coincidir com o primeiro se ambos os métodos forem permitidos. Os [dois cadastros da bancada](../EXP-003/src/main.rs#L47-L58) aceitam exclusivamente Basic e callbacks próprios. [O handler do token](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/token.rs#L834-L847) rejeita um método diferente do registrado.

## Teste independente dos bloqueios

O ensaio usa entrada e saída padrão, uma identidade sintética, chave e segredos descartáveis. Nenhum servidor é iniciado. O primeiro caso usa uma URI ilustrativa. Nos demais, o callback de `academy` elimina a divergência de cadastro. A troca via POST recebe um código novo obtido **com** S256 para que a recusa anterior não oculte a segunda. O controle positivo usa outro código.

| Caso | Resultado observado |
| --- | --- |
| S256 com retorno ausente do cadastro | Sem redirecionamento. A bancada mapeia a recusa para `invalid_request` |
| Retorno registrado, sem desafio | `invalid_request` com o estado original, sem código |
| S256 e segredo no corpo | `invalid_client`, sem ID Token |
| S256 e segredo em Basic | ID Token e access token presentes |

Para reproduzir na raiz com Bash, Rust, OpenSSL e Python 3, use o bloco abaixo. A execução original usou o cache local de dependências do Cargo com `--offline`.

```bash
(
set -eu
export CARGO_TARGET_DIR="$(mktemp -d)"
trap 'rm -r -- "$CARGO_TARGET_DIR" </dev/null' EXIT
cargo build --manifest-path docs/research/3-step/experiments/EXP-003/Cargo.toml --locked -j4
python3 - "$CARGO_TARGET_DIR/debug/he4rt-op-http" <<'PY'
import base64, hashlib, json, os, secrets, subprocess, sys, tempfile, time
from urllib.parse import parse_qs, urlsplit

def b64(s):
    return base64.urlsafe_b64encode(s).rstrip(b'=').decode()

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["openssl", "genrsa", "-out", tmp+"/first.pem", "2048"], check=True)
    secret = secrets.token_hex()
    env = dict(os.environ, KEY_DIR=tmp, ACADEMY_SECRET=secret, CONF_SECRET=secrets.token_hex())
    with subprocess.Popen([sys.argv[1]], text=True, env=env,
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE) as op:
        def call(cmd, data, auth=None):
            msg = dict(cmd=cmd, data=data, auth=auth, time=int(time.time()))
            print(json.dumps(msg), file=op.stdin, flush=True)
            return json.loads(op.stdout.readline())

        def authorize(verifier=None, callback=None):
            req = dict(client_id="academy", redirect_uri=callback or "http://127.0.0.1:19101/callback",
                       scope="openid", response_type="code", state=secrets.token_hex(),
                       nonce=secrets.token_hex())
            if verifier:
                req.update(code_challenge=b64(hashlib.sha256(verifier.encode()).digest()),
                           code_challenge_method="S256")
            result = call("authorize", req)
            if callback:
                assert result == {"error":"invalid_request"}
                print("callback não cadastrado, sem redirecionamento")
                return
            out = parse_qs(urlsplit(result["location"]).query)
            assert out["state"] == [req["state"]]
            return out

        authorize(secrets.token_urlsafe(48), "https://suite.example.test/callback")
        missing = authorize()
        assert missing.get("error") == ["invalid_request"] and "code" not in missing
        print("sem PKCE", missing["error"][0])
        for method in ("post", "basic"):
            verifier = secrets.token_urlsafe(48)
            token = dict(code=authorize(verifier)["code"][0], grant_type="authorization_code",
                         redirect_uri="http://127.0.0.1:19101/callback", code_verifier=verifier)
            if method == "post":
                token.update(client_id="academy", client_secret=secret)
                out = call("token", token)
                assert out["error"] == "invalid_client" and "id_token" not in out
                print("S256 + POST", out["error"])
            else:
                auth = "Basic " + base64.b64encode(("academy:" + secret).encode()).decode()
                out = call("token", token, auth)
                assert out.get("id_token") and out.get("access_token")
                print("S256 + Basic OK")
PY
)
```

## Critério para retomar

Os testes locais reproduzem os campos decisivos e não medem o comportamento do navegador, o login, a validação dos tokens ou a classificação das falhas pelo runner. Para um ensaio completo, cadastrar os retornos exatos da suíte no OP isolado, disponibilizar a interação e verificar com a OpenID Foundation se existe variante que use S256 em todos os fluxos e dispense POST. Manter as duas restrições do piloto. Executar módulos compatíveis isoladamente pode ampliar a evidência parcial. Um perfil de laboratório ampliado ou uma suíte modificada exigiria relatório separado e não comprovaria o perfil implantado.
