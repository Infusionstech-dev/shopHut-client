import { FRONTEND_URL } from "@/constant/apiEndpoint";

export default function robots() {
    return {
        rules: [
            {
                userAgent: '*',
                allow: '/',
                disallow: ['/admin']
            }
        ],
        sitemap: `${FRONTEND_URL}/sitemap.xml`,
    };
}
