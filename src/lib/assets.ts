/**
 * Resolve files in `public/` against the deployed base path.
 * Vite serves from `/` in development and `/the-chat/` on GitHub Pages.
 */
export const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;

export const mediaUrl = (file: string) => assetUrl(`media/${file}`);
