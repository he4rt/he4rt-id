export type ChallengePage = {
    registration: boolean;
    rememberDays: number;
    recentPassword: boolean;
    totpEnabled: boolean;
    totpEnrolled: boolean;
    canEnroll: boolean;
};

export type AuthenticatorSetup = { secret: string; uri: string };
