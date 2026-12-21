# Matriz de requisitos do He4rt ID

[Fase 1](README.md) · [Decisões de produto](../README.md)

**P** bloqueia o piloto integrado se faltar a garantia. **O** bloqueia a operação com usuários reais. **E** se aplica à expansão para terceiros. Uma prova de laboratório pode ser parcial. A ausência de evidência mantém a garantia pendente.

MUST indica obrigação, SHOULD indica recomendação e MAY indica opção da especificação, sob as condições da linha. **Local** identifica política da He4rt. O responsável é quem precisa garantir o resultado, mesmo quando o controle fica fora do motor. OP é o provedor OpenID. RP é o produto cliente.

## Entrada e autorização

| ID | Cenário e condição | Garantia | Fonte e seção | Força normativa | Decisão local e prioridade | Responsável | Teste e resultado esperado |
| --- | --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Cadastro direto ou iniciado por um produto | Conta pode existir sem equipe. | [Produto](../README.md) | Local | P · Centralizar cadastro. | Contas | Criar conta sem equipe. Abrir a central ou retomar a tentativa validada. |
| REQ-002 | Há segundo fator pendente | A autorização depende da autenticação completa da pessoa na tentativa correta. | [Core §3.1.2.3][core] | MUST autenticar. MFA e vínculo da tentativa são locais. | P · Preservar contexto ao regenerar sessão. | Contas e OP | Em duas abas com clientes distintos, concluir MFA na primeira. Não emitir código antes da prova nem trocar os destinos. |
| REQ-003 | RP conhece o emissor | Metadados, URL de descoberta e `iss` concordam exatamente. | [Discovery §§3, 4.3][disc] | MUST ao oferecer Discovery | P · HTTPS, emissor pré-configurado, anunciar capacidades reais. | OP e RP | Obter metadados e chaves por TLS. Rejeitar emissor divergente mesmo com token assinado. |
| REQ-004 | Cliente web pede autorização | Usar URI previamente cadastrada por igualdade de string. Sem redirecionamento automático para cliente ou URI inválidos. | [RFC 9700 §2.1][bcp] e [RFC 6749 §4.1.2.1][oauth] | MUST e MUST NOT. Exceção de porta para apps nativos fora do escopo. | P · Cadastro estático por cliente e ambiente. | OP | Cliente desconhecido ou barra final diferente produz erro no OP, sem código nem retorno externo. |
| REQ-005 | Callback de sucesso ou erro | Impedir CSRF e correlacionar a resposta à tentativa do navegador. | [RFC 9700 §2.1][bcp] e [RFC 6749 §§4.1.2–4.1.2.1][oauth] | MUST impedir CSRF e devolver `state` idêntico se enviado. PKCE confirmado MAY prover proteção. | P · Sempre usar `state` descartável por tentativa. | RP e OP | Recusar valor ausente, divergente ou já consumido. Não abrir sessão. |
| REQ-006 | Cliente confidencial usa código | Verificar PKCE na troca e impedir downgrade. | [RFC 9700 §2.1.1][bcp] e [RFC 7636 §§4.2–4.6][pkce] | Servidor MUST suportar PKCE. Cliente confidencial SHOULD usá-lo. Cliente capaz MUST usar S256 ao usar PKCE. | P · Exigir S256 em todos os pedidos. | OP e RP | Recusar desafio ausente ou `plain`. Verificador ausente ou errado não emite tokens. Par correto permite troca. |
| REQ-007 | Compartilhamento com cliente conhecido | Obter decisão antes de liberar atributos. A recusa encerra a tentativa. | [Core §§3.1.2.4–3.1.2.6][core] e [RFC 6749 §4.1.2.1][oauth] | MUST obter decisão. MAY usar autorização prévia. | P · Política interna por cliente e escopo. E · Consentimento explícito por pessoa e nova aprovação ao ampliar dados. | OP | Escopo não permitido não é concedido. Recusa explícita retorna `access_denied` e `state` à URI válida, sem código ou novo vínculo. |

## Troca do código e identidade

| ID | Cenário e condição | Garantia | Fonte e seção | Força normativa | Decisão local e prioridade | Responsável | Teste e resultado esperado |
| --- | --- | --- | --- | --- | --- | --- | --- |
| REQ-008 | Cliente confidencial chama o endpoint de token | Autenticar o cliente no servidor. | [RFC 6749 §§2.3.1, 4.1.3][oauth] | MUST autenticar. Servidor com senhas de cliente MUST suportar Basic. | P · `client_secret_basic` sobre TLS. | OP e backend do RP | Mesmo com PKCE correto, segredo ausente ou incorreto não produz token. |
| REQ-009 | Troca dentro de prazo curto | Verificar prazo, cliente original e mesma URI enviada na autorização. | [RFC 6749 §§4.1.2–4.1.3][oauth] | MUST vincular e expirar rapidamente. SHOULD limitar a dez minutos. | P · Definir duração explícita no ensaio. | OP | Testar códigos distintos com prazo vencido, outro cliente autenticado e outra URI. Cada troca é recusada. |
| REQ-010 | Repetição ou concorrência | Código aceita uma única troca bem-sucedida. | [RFC 6749 §4.1.2][oauth] | MUST negar reuso. SHOULD revogar tokens derivados quando possível. | P · Consumo atômico e durável. | OP e persistência | Dois processos no mesmo banco disputam o código. Uma emissão, uma recusa. Nova tentativa após reinício continua recusada. Registrar destino dos tokens anteriores. |
| REQ-011 | RP envia `nonce` | O ID token deve conter o mesmo valor e o RP deve conferi-lo. | [Core §§2, 3.1.3.7][core] | MUST quando enviado. SHOULD detectar reutilização. | P · Exigir nonce por tentativa nos dois RPs. | OP e RP | Trocar entre abas ou omitir o nonce na fixture assinada. Não criar sessão local. |
| REQ-012 | RP recebe ID token | Validar emissor, audiência, expiração e autenticidade antes de aceitar identidade. | [Core §§2, 3.1.3.7, 15.1][core] e [RFC 8725 §3.1][jwt] | MUST validar `iss`, `aud`, `exp`. O OP assinado deste piloto MUST suportar RS256. Core permite validar o emissor por TLS em vez da assinatura na comunicação direta com token endpoint. | P · Sempre verificar assinatura RS256 com chave do emissor, audiência única e `azp` compatível se presente. | RP e OP | Recusar token da Academy na Conf, token expirado ou assinatura inválida. Aceitar o controle válido. |
| REQ-013 | Publicação e rotação normal de chaves | JWKS contém apenas chaves públicas. O RP consegue validar a transição. | [Discovery §3][disc], [Core §§10.1–10.1.1][core] e [RFC 7517 §5][jwk] | MUST excluir segredo e incluir `kid` no cabeçalho quando há várias chaves assimétricas. SHOULD reter públicas anteriores por prazo razoável. | P · Usar `kid` e testar sobreposição até a última expiração mais tolerância. | Operação do OP e RP | Publicar nova chave, mudar a assinatura e conferir tokens vigentes de ambas as gerações. Verificar ausência de material privado. |
| REQ-014 | Retorno ao produto | Vincular por `(iss, sub)` e manter autorização local. | [Core §§2, 5.7, 8][core] e [Identity Only](../README.md) | MUST manter `sub` único e sem reatribuição no emissor. Papéis são política local. | P · Unicidade local do vínculo. Não exigir o mesmo `sub` entre setores. | OP e produtos | Alterar e-mail e preservar vínculo. Remover papel na Academy sem mudar a Conf. Não emitir roles ou permissões no ID token. |
| REQ-015 | UserInfo com escopo `openid` | Autorizar pelo access token e usar apenas dados do sujeito autenticado. | [Core §§5.3.1–5.3.2][core] | MUST devolver `sub` no sucesso e descartar dados se divergir do ID token. | P · UserInfo mínimo com `sub`. | OP e RP | Sem token válido, negar acesso. Com token válido, não devolver e-mail. RP ignora resposta de sujeito diferente. |

## Sessões e operação

| ID | Cenário e condição | Garantia | Fonte e seção | Força normativa | Decisão local e prioridade | Responsável | Teste e resultado esperado |
| --- | --- | --- | --- | --- | --- | --- | --- |
| REQ-016 | Pedido com `prompt` | Respeitar a interação solicitada. | [Core §§3.1.2.1, 3.1.2.3, 15.1][core] | MUST suportar `prompt`. `none` proíbe interface. `login` exige reautenticação. `consent` e `select_account` SHOULD solicitar interação correspondente. | P · Validar combinações e tratar o estado da sessão. | OP | Sem sessão, `none` retorna erro sem tela. Com sessão, `login` exige nova prova. `none login` falha. |
| REQ-017 | RP define `max_age` | Usar idade da última autenticação efetiva e incluir `auth_time`. | [Core §§2, 3.1.2.1, 15.1][core] | MUST tentar reautenticar após limite e devolver `auth_time` no sucesso. | P · Não atualizar a hora apenas porque houve SSO. | OP e RP | Sessão recente conserva horário. `max_age=0` requer nova prova. Se interação for necessária com `prompt=none`, retornar erro. |
| REQ-018 | SSO e saída | Distinguir sessão central e sessões dos produtos. | [Produto](../README.md) e [RP-Initiated Logout §3][logout] | Local. Se habilitar retorno pós-logout, MUST validar destino registrado e legitimidade do pedido. | P · Cookies restritos ao host. Saídas local e central explícitas. | OP e RPs | Abrir Conf com sessão do ID iniciada pela Academy e receber novo código. Sair da Conf preserva Academy. Sair do ID impede novo SSO silencioso. |
| REQ-019 | Suspensão ou retirada de acesso | Bloquear nova emissão e medir acesso residual. | [Produto](../README.md) e [RFC 7009 §§2–2.1][rev] | Suspensão é local. Na implementação da RFC, MUST suportar revogação de refresh tokens e SHOULD de access tokens. | O · Fixar prazo residual e testar. E · Retirar consentimento. Sem refresh no piloto. | Operação do ID e RPs | Suspender a conta e negar nova autorização. Cronometrar até cessar acesso local. Sem limite aprovado, resultado pendente. |
| REQ-020 | Dependência ou incorporação | Conhecer origem, licença e obrigações para o uso pretendido. | [Objetivo de distribuição](../README.md) | Local | P · Registrar compatibilidade com a distribuição MIT ou separar a alternativa para análise. | Engenharia e responsável pela distribuição | Reconstituir versões, licenças e avisos. Identificar condições incompatíveis ou incertas antes da adoção. |
| REQ-021 | Operar uma versão com usuários reais | Demonstrar manutenção e conformidade do conjunto implantável. | [Plano de pesquisa](../README.md) e [testes de provedores](https://openid.net/certification/connect_op_testing/) | Local | O · Triagem de dependências e evidência dos perfis aplicáveis. | Engenharia e operação | Reproduzir auditoria do lockfile e perfis Basic OP e Config OP. Registrar falhas, avisos, testes pulados e plano de atualização. Falha obrigatória ou risco crítico sem tratamento impede liberação. |

## Leitura das fontes

O recorte usa [OAuth 2.0][oauth] com as atualizações de segurança da [BCP 240][bcp], [OIDC Core 1.0 com errata 2][core] e [Discovery 1.0 com errata 2][disc]. A matriz orienta a comparação e não esgota a conformidade. Na revisão de REQ-016 e REQ-021, inclua o mínimo de Core §15.1 para `display`, `ui_locales`, `claims_locales` e `acr_values`. O uso válido desses parâmetros, por si só, não pode causar erro. O piloto pressupõe relacionamento pré-configurado com os dois clientes. Reavalie Core §15.2 antes de oferecer registro dinâmico.

[core]: https://openid.net/specs/openid-connect-core-1_0.html
[disc]: https://openid.net/specs/openid-connect-discovery-1_0.html
[bcp]: https://www.rfc-editor.org/rfc/rfc9700.html
[oauth]: https://www.rfc-editor.org/rfc/rfc6749.html
[pkce]: https://www.rfc-editor.org/rfc/rfc7636.html
[jwk]: https://www.rfc-editor.org/rfc/rfc7517.html
[jwt]: https://www.rfc-editor.org/rfc/rfc8725.html
[logout]: https://openid.net/specs/openid-connect-rpinitiated-1_0.html
[rev]: https://www.rfc-editor.org/rfc/rfc7009.html
