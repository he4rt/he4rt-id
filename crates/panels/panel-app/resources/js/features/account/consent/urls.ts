export const urls = {
    agent: () => '/app/mcp/authorize',
    decide: () => '/app/account/consent',
    resume: (tx: string) => `/app?tx=${tx}`,
};
