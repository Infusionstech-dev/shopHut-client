'use client';

import { Card, Spin, message } from 'antd';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import axios from 'axios';
import NoProduct from '../common/NoProduct';
import { API_URL } from '@/constant/apiEndpoint';
import ProductCard from '../common/ProductCard';

const ComparedList = () => {
    const router = useRouter();
    const { isLoggedIn } = useAppContext();
    const [compareList, setCompareList] = useState([]);
    const [loading, setLoading] = useState(false);

    const fetchCompareList = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            if (!token) {
                message.error('You are not logged in. Redirecting to login.');
                router.push('/login');
                return;
            }

            const response = await axios.get(
                `${API_URL}user/compare-list/all`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );

            if (response?.data?.success) {
                setCompareList(response.data.data || []);
            } else {
                message.error('Failed to fetch the compared list.');
            }
        } catch (error) {
            message.error(
                error.response?.data?.message || 'Something went wrong. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCompareList();
    }, [router, isLoggedIn]);

    const removeFromCompare = async (productId) => {

        setLoading(true)
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                message.error('You are not logged in. Please log in to add items to your compare list.');
                return;
            }

            // The same toggle as adding: a product already on the list is removed.
            const response = await axios.post(`${API_URL}user/compare-list/action`, { productId });

            if (response?.data?.success) {
                fetchCompareList();
                message.success('Product removed from compare list successfully.');
            }
            else {
                message.error('Failed to remove product to compare list. Please try again.');
            }
        } catch (error) {
            message.error(
                error?.response?.data?.message || 'Something went wrong. Please try again.'
            );
        } finally {
            setLoading(false)
        }
    };

    return (
        <Card title="Compared List">
            <Spin spinning={loading}>
                {compareList.length > 0 ? (
                  <div className='all-wishlist-products'>
                  {
                      compareList?.map(itm => {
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
                              isCompared={true}
                              removeFromCompare={removeFromCompare}
                          />
                      })
                  }
              </div>
                ) : (
                    <NoProduct text="No compare list found." />
                )}
            </Spin>
        </Card>
    );
};

export default ComparedList;
