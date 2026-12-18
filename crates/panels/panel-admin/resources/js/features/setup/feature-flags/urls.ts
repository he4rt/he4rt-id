import { adminUrls } from '../../../lib/urls';

export const flagUrls = {
    index: adminUrls.featureFlags,
    change: (userId?: number, teamSlug?: string) => {
        const filters = new URLSearchParams();
        if (userId !== undefined) filters.set('target', String(userId));
        if (teamSlug) filters.set('team', teamSlug);
        return filters.size ? `${adminUrls.featureFlags()}?${filters}` : adminUrls.featureFlags();
    },
};
