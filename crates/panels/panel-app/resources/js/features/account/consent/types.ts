export type Confirmation = {
    tx: string;
    application: string;
    destination: string;
    email: string;
    reauth: boolean;
};

export type AgentConfirmation = {
    agent: string;
    destination: string;
    email: string;
    flow: string;
};
