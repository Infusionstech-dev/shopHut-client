'use client';

import { useAppContext } from '@/context/AppContext';
import { Button, Card } from 'antd';
import { useRouter } from 'next/navigation';
import React, { useEffect } from 'react';

const MyAddress = () => {

    const router = useRouter();
    const { authData } = useAppContext();

    useEffect(() => {
        if (!authData?.isAuth) {
            router.push('/login');
        }
    }, [authData?.isAuth, router]);

    return (
        <Card
        title={'My Address'}
        extra={<Button type='primary'>Add Address</Button>}
        >
            My Address will be here
        </Card>
    );
};

export default MyAddress;