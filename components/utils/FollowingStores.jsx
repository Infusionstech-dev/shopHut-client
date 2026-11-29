'use client';

import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import { Button, Card, Spin, Typography, message } from 'antd';
import axios from 'axios';
import NoProduct from '../common/NoProduct';
import { API_URL } from '@/constant/apiEndpoint';
import { formatDate } from '@/utils/helper';

const FollowingStores = () => {
    const router = useRouter();
    const { isLoggedIn } = useAppContext();
    const [stores, setStores] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchFollowingStores = async () => {
            try {
                setLoading(true);
                const token = localStorage.getItem('token');
                if (!token) {
                    message.error('You are not logged in. Redirecting to login.');
                    router.push('/login');
                    return;
                }

                const response = await axios.get(
                    `${API_URL}user/store/following-list?time_zone=Asia%2FDhaka&order_by=created_at&type=desc&page=1`,
                    {
                        headers: { Authorization: `Bearer ${token}` },
                    }
                );

                if (response.status === 200) {
                    setStores(response?.data?.data?.data || []);
                } else {
                    message.error('Failed to fetch stores.');
                }
            } catch (error) {
                message.error(
                    error.response?.data?.message || 'Something went wrong. Please try again.'
                );
            } finally {
                setLoading(false);
            }
        };

        fetchFollowingStores();
    }, [router, isLoggedIn]);

    return (
        <Card title="Following Stores">
            <Spin spinning={loading}>
                {stores.length > 0 ? (
                    <ul>
                        {stores.map((store) => {
                            
                            return (
                                <div key={store?.id} className='follow-list-card'>
                                    <div>
                                    <Typography.Title level={4} style={{ margin: '0' }}>{store?.store?.name}</Typography.Title>
                                    <Typography.Text
                                    style={{ marginTop: '6px', display: 'inline-block', fontSize: '12px' }}
                                    >Member since</Typography.Text>
                                    <p style={{ margin: '0' }}> <b>{formatDate(store?.store?.created_at)}</b> </p>
                                    </div>
                                    <Button
                                    onClick={()=> router.push(`/shop/details?slug=${store?.slug}`)}
                                    >Visit store</Button>
                                </div>
                            )
                        })}
                    </ul>
                ) : (
                    <NoProduct text="No store found" />
                )}
            </Spin>
        </Card>
    );
};

export default FollowingStores;
