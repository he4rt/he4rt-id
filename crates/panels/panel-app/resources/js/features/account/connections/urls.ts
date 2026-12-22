export const urls = {
    revoke: (clientId: string) => '/app/account/grants/' + encodeURIComponent(clientId),
    discovery: () => '/.well-known/openid-configuration',
};
