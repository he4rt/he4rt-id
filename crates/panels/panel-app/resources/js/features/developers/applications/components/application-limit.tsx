import { StatusAlert } from '@/components/feedback/status-alert';

export function ApplicationLimit({ limit }: { limit: number }) {
    return (
        <StatusAlert status="warning">
            {`Você atingiu o limite de ${limit} aplicações. Desativar uma aplicação não libera uma vaga.`}
        </StatusAlert>
    );
}
