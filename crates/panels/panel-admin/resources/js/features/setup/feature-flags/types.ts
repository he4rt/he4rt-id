export type FeatureFlag = {
    name: string;
    scope: { value: 'global' | 'user' | 'unsupported'; label: string };
    rich: boolean;
    value?: unknown;
};

export type FlagChange = {
    id: number;
    name: string;
    actorId: number;
    userId: number | null;
    operation: string;
    createdAt: string;
};

export type FeatureFlagsProps = {
    name: string;
    flags: FeatureFlag[];
    selectedUser: { id: number; name: string; email: string } | null;
    target: string;
    changes: FlagChange[];
    status?: string | null;
};
