export type Direction = 'inbound' | 'outbound';
export type State =
    | 'scheduled'
    | 'sent'
    | 'delayed'
    | 'delivered'
    | 'opened'
    | 'clicked'
    | 'bounced'
    | 'failed'
    | 'suppressed'
    | 'complained'
    | 'received'
    | 'unknown';
export type Label<T> = { value: T; label: string };
export type Message = {
    id: number;
    direction: Label<Direction>;
    sender: string;
    recipients: string;
    subject: string;
    state: Label<State>;
    lastEventAt: string;
};
export type MailDirectoryProps = {
    messages: Message[];
    total: number;
    pageSize: number;
    filters: { search: string; direction: Direction | null; state: State | null; page: number };
    totals: { delivered: number; opened: number; clicked: number; bounced: number };
    states: Label<State>[];
    status?: string | null;
};
export type Body = {
    html: string | null;
    text: string | null;
    attachments: { id: string; filename: string; contentType: string; size: number }[];
    cc: string[];
    bcc: string[];
    replyTo: string[];
    messageId: string | null;
    tags: [string, string][];
    authentication: [string, string][];
};
export type MailPageProps = {
    message: Message;
    externalId: string;
    provider: string;
    events: { id: number; kind: Label<State>; occurredAt: string; detail: string | null }[];
    private: boolean;
    canResend: boolean;
    canFetch: boolean;
    mailer: string;
    content: Body | null;
    status?: string | null;
};
export type TestMailProps = { recipient: string; mailer: string };

export type TemplatesProps = {
    templates: { name: string; title: string }[];
    selected: string;
    preview: { subject: string; sender: string; html: string | null; text: string | null } | null;
};
