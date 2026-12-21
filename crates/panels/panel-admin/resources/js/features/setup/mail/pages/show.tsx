import { StatusAlert } from '@/components/feedback/status-alert';
import { PageHeader } from '@/components/layouts/page-header';
import { AdminLayout } from '../../../../layouts/admin-layout';
import { BackToMail } from '../components/back-to-mail';
import { Redelivery, SyncContent } from '../components/mail-actions';
import { MessageBody } from '../components/message-body';
import { Envelope, Timeline } from '../components/message-info';
import type { MailPageProps } from '../types';

export default function ShowMail(props: MailPageProps) {
    const { message, events, content, canResend, mailer, status } = props;
    return (
        <div className="grid min-w-0 gap-6">
            <PageHeader
                title={message.subject || '(Sem assunto)'}
                eyebrow={message.direction.value === 'inbound' ? 'Entrada' : 'Saída'}
                actions={<BackToMail />}
            />
            {status && <StatusAlert>{status}</StatusAlert>}
            <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
                <div className="grid min-w-0 gap-4">
                    <Envelope {...props} />
                    {content ? (
                        <MessageBody canFetch={props.canFetch} content={content} id={message.id} />
                    ) : props.private ? (
                        <StatusAlert status="warning">
                            O conteúdo e os anexos desta mensagem são privados. O reenvio está desativado.
                        </StatusAlert>
                    ) : props.canFetch ? (
                        <SyncContent id={message.id} />
                    ) : (
                        <StatusAlert status="warning">
                            O conteúdo ainda não está disponível. Confira o estado do envio e a conexão com o provedor.
                        </StatusAlert>
                    )}
                </div>
                <div className="grid min-w-0 gap-4">
                    <Timeline events={events} />
                    {canResend && <Redelivery id={message.id} mailer={mailer} />}
                </div>
            </div>
        </div>
    );
}
ShowMail.layout = [AdminLayout];
