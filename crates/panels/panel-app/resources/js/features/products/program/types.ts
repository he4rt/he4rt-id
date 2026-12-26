export type ProductId = 'academy' | 'conf';

export type Membership = {
    role: 'student' | 'instructor' | 'attendee';
    roleLabel: string;
    selections: number[];
};

export type ProgramPage = {
    product: ProductId;
    member: Membership | null;
    notice: string | null;
    /** Members may try the instructor role on their own. False in production. */
    demonstration: boolean;
};
