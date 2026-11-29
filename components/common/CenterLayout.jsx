import React from 'react';

const CenterLayout = ({ children }) => {
    return (
        <div
        style={{
            width: '100%',
            height: '100vh',
            position: 'relative',
        }}
        >
            <div
                style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                }}
            >
                {children}
            </div>
        </div>
    );
};

export default CenterLayout;
