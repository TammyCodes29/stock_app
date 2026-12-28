export const escapeHtml = (value: string) => value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export const replaceTemplateToken = (template: string, token: string, value: string) =>
    template.replaceAll(token, () => value);

export const normalizeAppUrl = (value?: string) => {
    try {
        const url = new URL(value || 'https://signalist.app');
        if (url.protocol !== 'https:' && url.protocol !== 'http:') return 'https://signalist.app';
        return url.toString().replace(/\/$/, '');
    } catch {
        return 'https://signalist.app';
    }
};