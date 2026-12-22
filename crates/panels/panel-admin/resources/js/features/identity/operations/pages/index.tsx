import { StatusAlert } from '@/components/feedback/status-alert';
import { Directory } from '../components/directory';
import { OperationsHeader } from '../components/operations-header';
import { SigningKey } from '../components/signing-key';
import type { OperationsPage } from '../types';
import '../operations.css';

export default function Operations({ operator, summary, section, status }: OperationsPage) {
    return (
        <main className="mx-auto w-full min-w-0 max-w-6xl px-4 pb-12 sm:px-8">
            <OperationsHeader current={section.value} operator={operator} summary={summary} />
            {status && <StatusAlert className="mb-4">{status}</StatusAlert>}
            {section.value === 'keys' ? (
                <SigningKey active={section.data} />
            ) : (
                <Directory key={section.value} section={section} />
            )}
        </main>
    );
}
