export const profileUrls = {
    meGuide: () => '/docs/api/me#faça-a-consulta',
    mcpGuide: () => '/docs/api/mcp#conecte-o-codex',
    avatar: () => '/app/account/avatar',
    tokens: () => '/app/account/tokens',
    token: (id: number) => `/app/account/tokens/${id}`,
    sessions: () => '/app/account/sessions',
    otherSessions: () => '/app/account/other-sessions',
    device: (handle: string) => `/app/account/sessions/${handle}`,
    recoveryCodes: () => '/app/account/recovery-codes',
    factor: (factor: 'authenticator' | 'passkey') => `/app/account/factors/${factor}`,
    enroll: () => '/app/two-factor?setup=1',
};
