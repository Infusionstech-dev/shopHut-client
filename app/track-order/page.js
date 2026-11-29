import Breadcrumbs from '@/components/common/Breadcrumbs';
import Layout from '@/components/common/Layout';
import OrderTrack from '@/components/Input/OrderTrack';
import React from 'react';

const page = () => {
    return (
        <Layout>
            <div className='mini-container track-order-container'>
                <Breadcrumbs title='Track order' />
                <div className='contact-title'>
                    <h5>Track Your Order</h5>
                    <p>Have an order? Want to know where your order is now?</p>
                </div>
                <OrderTrack />
            </div>
        </Layout>
    );
};

export default page;