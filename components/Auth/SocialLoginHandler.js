import { message } from 'antd';
import { API_URL, USE_MOCK } from '@/constant/apiEndpoint';

export const handleSocialLogin = (service) => {
    if (USE_MOCK) {
        message.info('Social login is not available in demo mode. Use email and password instead.');
        return;
    }
    // The backend signs in with Google, sets the refresh cookie and sends the browser back to the
    // shop, which is then signed in by its usual refresh on load: no token travels in a URL.
    const redirectUrl = `${API_URL}auth/social/${service}`;
    window.location.href = redirectUrl;
};
