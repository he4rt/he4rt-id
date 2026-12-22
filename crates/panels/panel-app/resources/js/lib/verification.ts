import { HttpNetworkError, HttpResponseError } from '@inertiajs/core';
import { http } from '@inertiajs/react';
import { panelUrls } from './urls';

export async function postVerification<T>(url: string, data: object, signal: AbortSignal): Promise<T> {
    const response = await http.getClient().request({
        url,
        method: 'post',
        data,
        signal,
        headers: { Accept: 'application/json' },
    });
    return JSON.parse(response.data);
}

export async function finishVerification(url: string, data: object, signal: AbortSignal, query = '') {
    const { redirect } = await postVerification<{ redirect: string }>(url, data, signal);
    if (redirect !== panelUrls.home()) throw new Error();
    window.location.replace(redirect + query);
}

export function verificationError(error: unknown, fallback: string) {
    if (error instanceof HttpResponseError) {
        if (error.response.status === 429) return 'Muitas tentativas. Aguarde um minuto e tente novamente.';
        if (error.response.status === 419) return 'Sua sessão expirou. Atualize a página e tente novamente.';
    }
    if (error instanceof HttpNetworkError) return 'Confira sua conexão e tente novamente.';
    return fallback;
}
