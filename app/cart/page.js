import React from 'react';
import Layout from '@/components/common/Layout';
import CartManagement from '@/components/utils/CartManagement';

const page = () => {
    return (
        <Layout>
            <CartManagement />
        </Layout>
    );
};

export default page;