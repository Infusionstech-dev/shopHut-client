import { FRONTEND_URL } from "@/constant/apiEndpoint";

export default function robots() {
    return {
        rules: [
            {
                userAgent: '*',
                allow: '/'
            }
        ],
        sitemap: `${FRONTEND_URL}/sitemap.xml`,
    };
}
