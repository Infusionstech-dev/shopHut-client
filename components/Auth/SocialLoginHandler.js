import { API_URL } from '@/constant/apiEndpoint';

export const handleSocialLogin = (service) => {
    // The backend signs in with Google, sets the refresh cookie and sends the browser back to the
    // shop, which is then signed in by its usual refresh on load: no token travels in a URL.
    const redirectUrl = `${API_URL}auth/social/${service}`;
    window.location.href = redirectUrl;
};
