import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'Signalist Stock Tracker',
        short_name: 'Signalist',
        description: 'Track stocks, watchlists, and market alerts with Signalist.',
        start_url: '/',
        display: 'standalone',
        background_color: '#05070b',
        theme_color: '#05070b',
        icons: [{
            src: '/app-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
        }],
    };
}