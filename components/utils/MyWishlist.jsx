'use client';

import { Card, Spin, message } from 'antd';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import axios from 'axios';
import NoProduct from '../common/NoProduct';
import { API_URL } from '@/constant/apiEndpoint';
import ProductCard from '../common/ProductCard';

const MyWishlist = () => {
    const router = useRouter();
    const { isLoggedIn } = useAppContext();
    const [wishlist, setWishlist] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchWishlist = async () => {
            try {
                setLoading(true);
                const token = localStorage.getItem('token');
                if (!token) {
                    message.error('You are not logged in. Redirecting to login.');
                    router.push('/login');
                    return;
                }

                const response = await axios.get(
                    `${API_URL}user/wishlist/all?time_zone=Asia%2FDhaka&order_by=created_at&type=desc&page=1`,
                    {
                        headers: { Authorization: `Bearer ${token}` },
                    }
                );

                if (response.status === 200) {
                    setWishlist(response?.data?.data?.data || []);
                } else {
                    message.error('Failed to fetch wishlist.');
                }
            } catch (error) {
                message.error(
                    error.response?.data?.message || 'Something went wrong. Please try again.'
                );
            } finally {
                setLoading(false);
            }
        };

        fetchWishlist();
    }, [router, isLoggedIn]);

    return (
        <Card title="My Wishlist">
            <Spin spinning={loading}>
                {wishlist.length > 0 ? (
                  <div className='all-wishlist-products'>
                  {
                      wishlist?.map(itm => {
                          return <ProductCard
                              isBlackBg={false}
                              isBorder={false}
                              data={{
                                id: itm?.product?.id,
                                title: itm?.product?.title,
                                selling: itm?.product?.selling,
                                offered: itm?.product?.offered,
                                image: itm?.product?.image,
                                rating: itm?.product?.rating
                              }}
                              key={itm?.id}
                          />
                      })
                  }
              </div>
                ) : (
                    <NoProduct text="No wishlisted product found." />
                )}
            </Spin>
        </Card>
    );
};

export default MyWishlist;
