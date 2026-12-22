# EXP-006 · Conformidade OIDC em ambiente isolado

[Hipótese e limites](../../hypotheses.md) · [IMPL-001](../../../2-step/implementations/authkestra.md) · [REQ-003 a REQ-018 e REQ-021](../../../1-step/requirements-matrix.md)

**Resultado parcial, 21/12/2026.** O plano Config OP passou contra documentos gerados pelo laboratório. Basic OP continua sem execução. A hipótese de conformidade do conjunto permanece inconclusiva. A liberação para usuários reais exige a prova do fluxo de autorização completo.

## O que foi testado

O critério era obter um resultado do verificador oficial de Discovery para o perfil proposto. O [gerador Rust](config.rs) usa [OidcDiscovery::from_config](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/discovery.rs#L92) de authkestra-op 0.16.1. Confere o sujeito público e S256. Restringe os métodos anunciados a `client_secret_basic`, retira `name` e `email` e acrescenta `nonce` e `auth_time` à lista de atributos. O resultado vale para esses ajustes explícitos.

O gerador cria uma chave de teste por execução com OpenSSL. A chave privada de assinatura permanece em memória. [TokenManager::public_jwk](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-engine/src/token/mod.rs#L490) fornece a chave pública para `JwksResponse`. O nginx responde por HTTPS exclusivamente com os dois documentos na rede Docker interna. O ID de emissor é `https://id.example.test`.

O [módulo oficial](https://gitlab.com/openid/conformance-suite/-/blob/bddc2777b6e2234632313d137fe2608ac716c5f2/src/main/java/net/openid/conformance/openid/OIDCCDiscoveryEndpointVerification.java) buscou `/.well-known/openid-configuration` e `/jwks.json` com HTTP 200. O resultado sustenta a estrutura dos metadados e das chaves públicas em REQ-003 e REQ-013. O teste não executa a autorização, a troca de código, UserInfo, a rotação ou a validação de certificados de produção. As URLs anunciadas descrevem o contrato pretendido. Só os documentos estão acessíveis.

## Evidência sanitizada

O módulo de Discovery apresentou o mesmo resultado na execução inicial e em duas repetições locais com chaves novas.

| Medida do plano `oidcc-config-certification-test-plan` | Resultado por execução |
| --- | --- |
| Módulo e variantes | `oidcc-discovery-endpoint-verification`, `static_client`, `discovery` |
| Estado | FINISHED, PASSED |
| Log | 47 entradas, com 32 SUCCESS, 6 INFO, 8 eventos sem resultado e 1 FINISHED |
| Anomalias | 0 FAILURE, 0 WARNING, 0 REVIEW, nenhum módulo pulado |

Dos seis INFO, um registra a criação da instância. Três verificações condicionais foram puladas porque os metadados omitem `userinfo_signing_alg_values_supported`, `registration_endpoint` e `request_object_signing_alg_values_supported`. As duas restantes indicam que `request_parameter_supported` e `claims_parameter_supported` assumem o padrão falso. Essas capacidades ficam fora do piloto.

A linha de totais do runner anuncia dois módulos. Sua [contagem em Python](https://gitlab.com/openid/conformance-suite/-/blob/bddc2777b6e2234632313d137fe2608ac716c5f2/scripts/run-test-plan.py#L576) inclui o nome do plano. O [plano Config OP](https://gitlab.com/openid/conformance-suite/-/blob/bddc2777b6e2234632313d137fe2608ac716c5f2/src/main/java/net/openid/conformance/openid/OIDCCConfigTestPlan.java) declara um módulo e o runner criou uma única instância dele por execução.

## Reprodução

No Linux, a partir da raiz do repositório, execute o [script](run.sh).

```bash
bash docs/research/3-step/experiments/EXP-006/run.sh
```

Ambiente usado em x86-64 com Rust 1.99, OpenSSL 4.1.1, Python 3.13.3, uv 0.6.16, Docker Engine 29.10.1 e Compose 5.8.1. Requer Git, curl e acesso aos registros para baixar dependências. O host precisa alcançar diretamente o IP privado do contêiner proxy na bridge Docker do Linux.

O script fixa o runner em `bddc2777b6e2234632313d137fe2608ac716c5f2`, as dependências em [Cargo.lock](Cargo.lock) e [requirements.txt](requirements.txt), e as imagens por digest em [compose.yaml](compose.yaml). O servidor da suíte usa a imagem oficial de digest iniciado por `78555748`, identificada separadamente do SHA do runner. O ambiente usa o perfil dev da suíte com certificados temporários e sem portas publicadas. Ao sair, o script encerra o projeto Compose único e remove os volumes e o diretório temporário. As imagens ficam no cache Docker.

## Retomada de Basic OP

Veja a [análise de compatibilidade e os quatro controles locais](basic.md). O runner reconheceu o plano Basic OP com `--list`. Não se iniciou nenhum módulo desse plano. A fixture serve apenas Discovery e JWKS. Faltam o login navegável, autorização, token, UserInfo e o cliente adicional que exercita autenticação por POST. Apontar o plano a essa fixture mediria a ausência das rotas do laboratório.

Para retomar, disponibilize o OP de teste completo na mesma rede isolada. Prepare um JSON temporário com o endereço de Discovery, clientes descartáveis, retornos exatos gerados pela suíte e automação de navegador para login e consentimento. O [perfil oficial](https://openid.net/certification/connect_op_testing/) pede dois clientes Basic e um POST. Use cadastro separado para a [variante POST](https://gitlab.com/openid/conformance-suite/-/blob/bddc2777b6e2234632313d137fe2608ac716c5f2/src/main/java/net/openid/conformance/openid/OIDCCBasicTestPlan.java#L84) somente no laboratório. Registre a diferença em relação ao perfil Basic-only e investigue a compatibilidade com S256 obrigatório sem relaxar o piloto.

No ambiente montado pelo script, substitua o comando de listagem pelo comando abaixo. Repita Config OP usando a descoberta do servidor ativo. Preserve os contadores, condições puladas e justificativas, sem credenciais ou dumps.

```bash
"$py" "$runner" --no-parallel \
  'oidcc-basic-certification-test-plan[server_metadata=discovery][client_registration=static_client]' \
  "$FIXTURE/basic.json"
```

Um resultado local positivo ainda exige avaliação separada para solicitar certificação oficial.
