import { ErrorPage, type ErrorPageProps } from '@/components/error-page';
import { documentationUrl } from '../urls';

export default function Index({ error }: ErrorPageProps) {
    return <ErrorPage error={error} home={{ href: documentationUrl(), label: 'Abrir documentação' }} />;
}
