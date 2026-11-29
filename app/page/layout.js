import Layout from '@/components/common/Layout';
import React from 'react';

const PagesLayout = ({ children }) => {
    return (
        <Layout>
            { children }
        </Layout>
    );
};

export default PagesLayout;