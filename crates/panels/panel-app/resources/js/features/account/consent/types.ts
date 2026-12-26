import type { SharedData } from '../../../lib/types';

export type Confirmation = {
    tx: string;
    application: string;
    destination: string;
    email: string;
    reauth: boolean;
    sandbox: boolean;
    shared: SharedData;
    emailWithheld: boolean;
};

export type AddressRequest = { tx: string; application: string; email: string };

export type AgentConfirmation = {
    agent: string;
    destination: string;
    email: string;
    flow: string;
    answered: boolean;
};
