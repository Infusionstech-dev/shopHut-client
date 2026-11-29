import ForgotPassword from '@/components/Auth/ForgotPassword';
import React from 'react';

const page = () => {
    return (
        <div
            style={{
                width: '100%',
                minHeight: '100vh',
                background: '#E5E4E2',
                paddingTop: '50px'
            }}
        >
            <ForgotPassword />
        </div>
    );
};

export default page;