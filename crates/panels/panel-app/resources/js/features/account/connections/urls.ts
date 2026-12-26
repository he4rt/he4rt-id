export const urls = {
    revokeAgent: (id: number) => '/app/account/agents/' + id,
    revoke: (clientId: string) => '/app/account/grants/' + encodeURIComponent(clientId),
};
