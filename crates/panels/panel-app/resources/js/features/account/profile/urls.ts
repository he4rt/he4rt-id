export const profileUrls = {
    avatar: () => '/app/account/avatar',
    sessions: () => '/app/account/sessions',
    device: (handle: string) => `/app/account/sessions/${handle}`,
    recoveryCodes: () => '/app/account/recovery-codes',
    factor: (factor: 'authenticator' | 'passkey') => `/app/account/factors/${factor}`,
    enroll: () => '/app/two-factor?setup=1',
};
