export const urls = {
    mcpGuide: () => '/docs/api/mcp#conecte-o-codex',
    revokeAgent: (id: number) => '/app/account/agents/' + id,
    revoke: (clientId: string) => '/app/account/grants/' + encodeURIComponent(clientId),
};
