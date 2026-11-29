import Layout from '@/components/common/Layout';
import React from 'react';

const ProductLayout = ({ children }) => {
    return (
        <Layout>
            { children }
        </Layout>
    );
};

export default ProductLayout;