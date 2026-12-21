import { adminUrls } from '../../../lib/urls';

const index = adminUrls.mail;
const show = (id: number) => index() + '/' + id;

export const mailUrls = {
    index,
    show,
    templates: (name?: string) => index() + '/templates' + (name ? '?template=' + encodeURIComponent(name) : ''),
    test: () => index() + '/test',
    resend: (id: number) => show(id) + '/redeliveries',
    sync: (id: number) => show(id) + '/synchronizations',
    attachment: (id: number, file: string) => show(id) + '/attachments/' + encodeURIComponent(file),
};
