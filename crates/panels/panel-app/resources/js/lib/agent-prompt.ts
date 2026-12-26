export function agentPrompt(issuer: string) {
    return `Adicione "Entrar com He4rt ID" ao projeto deste repositório.

1. Leia ${issuer}/llms.txt e siga o guia de primeiro login.
2. Se você aceita MCP, conecte em ${issuer}/mcp e use prepare_application no ambiente Teste. Eu reviso e concluo no navegador. Sem MCP, me diga o que preencher em ${issuer}/app/developers.
3. Use uma biblioteca OpenID Connect com PKCE S256, state e nonce. Valide o ID token no servidor e vincule a conta por iss e sub, nunca por e-mail.
4. Não peça o client secret no chat. Diga qual variável de ambiente preencher.
5. No fim, me ajude a testar: entrar, sair, voltar com a mesma conta e recusar.`;
}
