export const urls = {
    revoke: (clientId: string) => '/app/account/grants/' + encodeURIComponent(clientId),
};
