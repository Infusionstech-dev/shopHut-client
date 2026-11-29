import Register from '@/components/Auth/Register';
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
            <Register />
        </div>
    );
};

export default page;