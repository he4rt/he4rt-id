export type FeatureFlag = {
    name: string;
    scope: { value: 'global' | 'user' | 'team' | 'unsupported'; label: string };
    rich: boolean;
    value?: unknown;
};

export type FlagChange = {
    id: number;
    name: string;
    actorId: number;
    userId: number | null;
    teamId: number | null;
    operation: string;
    createdAt: string;
};

export type FeatureFlagsProps = {
    name: string;
    flags: FeatureFlag[];
    selectedUser: { id: number; name: string; email: string } | null;
    selectedTeam: { id: number; name: string; slug: string } | null;
    target: string;
    team: string;
    changes: FlagChange[];
    status?: string | null;
};
