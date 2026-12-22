export const profileUrls = {
    avatar: () => '/app/account/avatar',
    sessions: () => '/app/account/sessions',
    device: (handle: string) => `/app/account/sessions/${handle}`,
    enroll: () => '/app/two-factor?setup=1',
};
