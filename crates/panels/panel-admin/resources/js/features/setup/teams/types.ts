export type Team = {
    id: number;
    name: string;
    slug: string;
    color: string;
};

export type Member = {
    id: number;
    name: string;
    email: string;
};

export type DirectoryProps = {
    search: string;
    page: number;
    pageSize: number;
    total: number;
    teams: { team: Team; ownerEmail: string; memberCount: number }[];
    status?: string | null;
};

export type TeamProps = {
    team: Team;
    ownerId: number;
    members: Member[];
    status?: string | null;
};
