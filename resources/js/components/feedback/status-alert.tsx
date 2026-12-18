import { Alert, type AlertProps } from '@/components/ui/alert';

export interface StatusAlertProps {
    status?: AlertProps['status'];
    title?: string;
    children: string;
    className?: string;
}

export function StatusAlert({ status = 'success', title, children, className }: StatusAlertProps) {
    return (
        <Alert role={status === 'danger' ? 'alert' : 'status'} status={status} className={className}>
            <Alert.Indicator />
            <Alert.Content className="min-w-0">
                {title && (
                    <Alert.Title className="line-clamp-2 wrap-anywhere" title={title}>
                        {title}
                    </Alert.Title>
                )}
                <Alert.Description className="whitespace-pre-line wrap-anywhere">{children}</Alert.Description>
            </Alert.Content>
        </Alert>
    );
}
