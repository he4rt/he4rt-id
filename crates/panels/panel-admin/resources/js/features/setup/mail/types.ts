export type Direction = 'inbound' | 'outbound';
export type State =
    | 'pending'
    | 'accepted'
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
    attachments: { id: string; filename: string; contentType: string; size: number; archived: boolean }[];
    cc: string[];
    bcc: string[];
    replyTo: string[];
    messageId: string | null;
    tags: [string, string][];
    authentication: [string, string][];
};
export type MailPageProps = {
    message: Message;
    externalId: string | null;
    transportId: string | null;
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
export type Recipient = { name: string; email: string };

export type TemplateVariable = {
    path: string;
    origin: 'example' | 'generated' | 'mailable';
    value: unknown;
};

export type TemplatePreview = Pick<Body, 'html' | 'text' | 'cc' | 'bcc' | 'replyTo'> & {
    subject: string;
    sender: string;
    to: string[];
    variables: TemplateVariable[];
    globals: string[];
};

export type TemplatesProps = TestMailProps & {
    templates: { name: string; title: string }[];
    selected: string;
    preview: TemplatePreview | null;
    unresolved: string[];
    status?: string | null;
};
