import { message } from 'antd';
import { API_URL, USE_MOCK } from '@/constant/apiEndpoint';

export const handleSocialLogin = (service) => {
    if (USE_MOCK) {
        message.info('Social login is not available in demo mode. Use email and password instead.');
        return;
    }
    const redirectUrl = `${API_URL}user/social-login/redirect/${service}`;
    window.location.href = redirectUrl;
};
