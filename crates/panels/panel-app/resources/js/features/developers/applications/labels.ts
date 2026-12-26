import type { Application } from './types';

export const environmentLabels: Record<Application['environment'], string> = {
    sandbox: 'Teste',
    production: 'Produção',
};
