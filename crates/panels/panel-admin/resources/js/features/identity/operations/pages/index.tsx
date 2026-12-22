import { StatusAlert } from '@/components/feedback/status-alert';
import { Directory } from '../components/directory';
import { OperationsHeader } from '../components/operations-header';
import { OperationsLayout } from '../components/operations-layout';
import { SigningKey } from '../components/signing-key';
import type { OperationsPage } from '../types';
import '../operations.css';

export default function Operations({ summary, section, status }: OperationsPage) {
    return (
        <>
            <OperationsHeader section={section} summary={summary} />
            {status && <StatusAlert>{status}</StatusAlert>}
            {section.value === 'keys' ? (
                <SigningKey active={section.data} />
            ) : (
                <Directory key={section.value} section={section} />
            )}
        </>
    );
}

Operations.layout = [OperationsLayout];
