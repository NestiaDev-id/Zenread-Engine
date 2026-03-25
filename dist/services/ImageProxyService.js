import { HttpError } from '../models/error.js';
export class ImageProxyService {
    async streamImage(urlParam) {
        if (!urlParam) {
            throw new HttpError(400, 'MISSING_IMAGE_URL', 'Query parameter "url" is required');
        }
        let imageUrl;
        try {
            imageUrl = new URL(urlParam);
        }
        catch {
            throw new HttpError(400, 'INVALID_IMAGE_URL', 'Query parameter "url" must be a valid URL');
        }
        const upstream = await fetch(imageUrl, {
            headers: {
                Referer: `${imageUrl.origin}/`,
                Origin: imageUrl.origin,
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8'
            }
        });
        if (!upstream.ok || !upstream.body) {
            throw new HttpError(upstream.status || 502, 'UPSTREAM_IMAGE_FETCH_FAILED', `Failed to fetch image: ${imageUrl.toString()}`);
        }
        const headers = new Headers();
        const contentType = upstream.headers.get('content-type');
        const cacheControl = upstream.headers.get('cache-control');
        const contentLength = upstream.headers.get('content-length');
        if (contentType) {
            headers.set('content-type', contentType);
        }
        if (cacheControl) {
            headers.set('cache-control', cacheControl);
        }
        if (contentLength) {
            headers.set('content-length', contentLength);
        }
        return new Response(upstream.body, {
            status: upstream.status,
            headers
        });
    }
}
