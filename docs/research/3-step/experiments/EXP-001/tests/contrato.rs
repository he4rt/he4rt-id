//! Contratos entre crates. Cliente, autorização e armazenamento são fixtures locais.
use chrono::{Duration, Utc};
use openidconnect::{core::*, *};
use oxide_auth::code_grant::{accesstoken as flow, extensions::Pkce};
use oxide_auth::primitives::{
    grant::{Extensions, Grant, GrantExtension, Value},
    issuer::IssuedToken,
};
use std::{
    borrow::Cow,
    io::Write,
    process::{Command, Stdio},
};

const CALLBACK: &str = "https://app.example/callback";
struct Troca<'a>(&'a str);
impl flow::Request for Troca<'_> {
    fn valid(&self) -> bool {
        true
    }
    fn code(&self) -> Option<Cow<'_, str>> {
        Some("codigo-ficticio".into())
    }
    fn authorization(&self) -> flow::Authorization<'_> {
        flow::Authorization::UsernamePassword("app-a".into(), b"teste".as_slice().into())
    }
    fn client_id(&self) -> Option<Cow<'_, str>> {
        None
    }
    fn redirect_uri(&self) -> Option<Cow<'_, str>> {
        Some(CALLBACK.into())
    }
    fn grant_type(&self) -> Option<Cow<'_, str>> {
        Some("authorization_code".into())
    }
    fn extension(&self, name: &str) -> Option<Cow<'_, str>> {
        (name == "code_verifier").then_some(self.0.into())
    }
}

struct NonceOidc;
impl GrantExtension for NonceOidc {
    fn identifier(&self) -> &'static str {
        "oidc_nonce"
    }
}

#[test]
fn pkce_aceita_apenas_s256_e_exige_verificador_correto() {
    let pkce = Pkce::required();
    let (challenge, verifier) = PkceCodeChallenge::new_random_sha256();
    let s256 = || {
        pkce.challenge(Some("S256".into()), Some(challenge.as_str().into()))
            .unwrap()
    };
    assert!(pkce.challenge(None, None).is_err());
    assert!(
        pkce.challenge(Some("plain".into()), Some("teste".into()))
            .is_err()
    );
    assert!(pkce.verify(s256(), None).is_err());
    let (_, outro) = PkceCodeChallenge::new_random_sha256();
    assert!(
        pkce.verify(s256(), Some(outro.secret().as_str().into()))
            .is_err()
    );
    pkce.verify(s256(), Some(verifier.secret().as_str().into()))
        .unwrap();
}

#[test]
fn troca_sintetica_preserva_nonce_e_compoe_resposta_oidc() {
    use flow::{Input, Output, Request};
    let (challenge, verifier) = PkceCodeChallenge::new_random_sha256();
    let request = Troca(verifier.secret());
    let mut state = flow::AccessToken::new(&request);
    let Output::Authenticate { client, passdata } = state.advance(Input::None) else {
        panic!("cliente")
    };
    assert_eq!(client, "app-a");
    assert_eq!(passdata, Some(b"teste".as_slice()));
    assert!(matches!(
        state.advance(Input::Authenticated),
        Output::Recover {
            code: "codigo-ficticio"
        }
    ));

    let mut ext = Extensions::new();
    let pkce = Pkce::required();
    ext.set(
        &pkce,
        pkce.challenge(Some("S256".into()), Some(challenge.as_str().into()))
            .unwrap()
            .unwrap(),
    );
    ext.set(&NonceOidc, Value::private(Some("nonce-teste".into())));
    let grant = Grant {
        client_id: "app-a".into(),
        owner_id: "pessoa-teste".into(),
        scope: "openid".parse().unwrap(),
        redirect_uri: CALLBACK.parse().unwrap(),
        until: Utc::now() + Duration::seconds(60),
        extensions: ext,
    };
    let Output::Extend { extensions } = state.advance(Input::Recovered(Some(Box::new(grant))))
    else {
        panic!("extensões")
    };
    pkce.verify(extensions.remove(&pkce), request.extension("code_verifier"))
        .unwrap();
    let access_extensions = std::mem::take(extensions);
    let Output::Issue { grant } = state.advance(Input::Extended { access_extensions }) else {
        panic!("emissão")
    };
    let nonce = grant
        .extensions
        .clone()
        .remove(&NonceOidc)
        .unwrap()
        .into_private_value()
        .unwrap()
        .unwrap();
    let now = Utc::now();
    let claims = CoreIdTokenClaims::new(
        IssuerUrl::new("https://id.example".into()).unwrap(),
        vec![Audience::new(grant.client_id.clone())],
        now + Duration::seconds(180),
        now,
        StandardClaims::new(SubjectIdentifier::new(grant.owner_id.clone())),
        EmptyAdditionalClaims {},
    )
    .set_nonce(Some(Nonce::new(nonce)));
    // Chave descartável para verificar o formato. Não há PEM em disco.
    let pem = Command::new("openssl")
        .args(["genrsa", "-traditional", "2048"])
        .output()
        .unwrap();
    assert!(pem.status.success());
    let key = CoreRsaPrivateSigningKey::from_pem(
        std::str::from_utf8(&pem.stdout).unwrap(),
        Some(JsonWebKeyId::new("local".into())),
    )
    .unwrap();
    let jwks = CoreJsonWebKeySet::new(vec![key.as_verification_key()]);
    let issued = IssuedToken::without_refresh("access-teste".into(), now + Duration::minutes(5));
    let access = AccessToken::new(issued.token.clone());
    let id = CoreIdToken::new(
        claims,
        &key,
        CoreJwsSigningAlgorithm::RsaSsaPkcs1V15Sha256,
        Some(&access),
        None,
    )
    .unwrap();
    assert!(matches!(
        state.advance(Input::Issued(issued)),
        Output::Ok(_)
    ));
    let response = CoreTokenResponse::new(
        access,
        CoreTokenType::Bearer,
        CoreIdTokenFields::new(Some(id), EmptyExtraTokenFields {}),
    );
    let mut node = Command::new("node")
        .arg("tests/conferir.mjs")
        .stdin(Stdio::piped())
        .spawn()
        .unwrap();
    node.stdin
        .take()
        .unwrap()
        .write_all(&serde_json::to_vec(&(response, jwks)).unwrap())
        .unwrap();
    assert!(node.wait().unwrap().success());
}
