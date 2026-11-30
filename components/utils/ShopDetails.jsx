'use client';

import { API_URL, MEDIA_BASE } from '@/constant/apiEndpoint';
import { CaretDownOutlined, CaretUpOutlined, RightOutlined, StarOutlined, SwapOutlined } from '@ant-design/icons';
import { Button, Form, message, Select, Spin, Typography } from 'antd';
import axios from 'axios';
import React, { useEffect, useState } from 'react';
import ProductCard from '../common/ProductCard';
import NoProduct from '../common/NoProduct';
import { useSearchParams, useRouter } from 'next/navigation';
import { formatDate } from '@/utils/helper';
import { useAppContext } from '@/context/AppContext';

const items = [
    {
        value: 'featured',
        label: "Featured",
        icon: <SwapOutlined />,
    },
    {
        value: 'price_low_to_high',
        label: "Price low to high",
        icon: <CaretUpOutlined />,
    },
    {
        value: 'price_high_to_low',
        label: "Price high to low",
        icon: <CaretDownOutlined />,
    },
    {
        value: 'avg_customer_review',
        label: "Avg. Customer review",
        icon: <StarOutlined />,
    }
];

const ShopDetails = () => {
    const { isLoggedIn } = useAppContext();
    const [sortbyForm] = Form.useForm();
    const [shopDetails, setShopDetails] = useState(null);
    const [loading, setLoading] = useState(false);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const searchParams = useSearchParams()
    const slug = searchParams.get('slug');
    const router = useRouter();

    const handleSortByChange = (val) => {
        const currentUrl = new URL(window.location.href);
        const params = new URLSearchParams(currentUrl.search);
        
        if (val?.length && val !== "featured") {
            params.set('sort_by', val);
        } else {
            params.delete('sort_by');
        }
        router.push(`${currentUrl.pathname}?${params.toString()}`);
        setTimeout(() => {
            fetchData();
        }, 300);
    }

    const fetchShopDetailsHandler = async () => {
        setDetailsLoading(true);
    
        try {
            const urlParams = new URLSearchParams(window.location.search);
            const sort_by = urlParams.get('sort_by');
            // Up to 100 of the store's products on one page, as the Django store page showed.
            const url = `${API_URL}store?slug=${encodeURIComponent(slug)}&limit=100${sort_by ? `&sortby=${sort_by}` : ''}`;

            const response = await axios.get(url);
    
            if (response?.data?.success) {
                return response.data;
            } else {
                throw new Error('Failed to fetch shop details');
            }
        } catch (error) {
            // console.error('Error fetching shop details:', error);
            return null;
        } finally {
            setDetailsLoading(false);
        }
    };
    

    const fetchData = async () => {
        const data = await fetchShopDetailsHandler(slug);
        setShopDetails(data?.data);
    };

    // Again once the customer is known to be signed in: `following` is only true for them.
    useEffect(() => {
        if(slug){
            fetchData();
        }
    }, [slug, isLoggedIn]);

    const followStoreHandler = async (storeId) => {
        try {
            setLoading(true);
            if (!isLoggedIn) {
                message.error('Please login first');
                return;
            }
            // Follows the store, or unfollows it if already followed; data is every followed store id.
            const response = await axios.post(`${API_URL}user/store/follow`, { storeId });

            if (response?.data?.success) {
                fetchData();
            }
        } catch (error) {
            // console.error('Error following store:', error.response?.data || error.message);
        } finally {
            setLoading(false);
        }
    };



    return (
        <Spin spinning={detailsLoading}>
            <div className='shop-container'>
                <div className="store-container">
                    <div className="container inner-store-container">
                        <div className='first'>
                            <div>
                                {shopDetails?.store?.image ? <img src={MEDIA_BASE + shopDetails.store.image} alt="Logo" /> : ''}
                            </div>
                            <div>
                                <Typography.Title level={5} style={{ fontSize: '1.25em', margin: '0' }}>{shopDetails?.store?.name}</Typography.Title>
                                <Typography.Text>Avg. rating of this seller products is <b>{shopDetails?.review}</b></Typography.Text>
                            </div>
                            <div>
                                <Typography.Text>Member since</Typography.Text>
                                <Typography.Title level={5} style={{ fontSize: '0.90em', margin: '0' }}>{formatDate(shopDetails?.store?.createdAt)}</Typography.Title>
                            </div>
                        </div>
                        <Button
                            type='primary'
                            style={{
                                background: 'black',
                                color: 'white',
                                fontSize: '14px',
                                padding: '15px 30px'
                            }}
                            onClick={() => followStoreHandler(shopDetails?.store?.id)}
                            loading={loading}
                        > {shopDetails?.following ? "Following" : 'Follow'} </Button>
                    </div>
                </div>

                <div className='product-container'>
                    <div className='container shop-details-first-container'>
                        <div>
                            <span>Home</span>
                            <RightOutlined />
                            <span>{shopDetails?.store?.slug}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                            <span className='sort_by-text' style={{ marginRight: '10px' }}>Sort By</span>
                            <Form form={sortbyForm}>
                                <Form.Item name={'sortby'} style={{ margin: '0' }}>
                                    <Select
                                        defaultValue="featured"
                                        style={{
                                            minWidth: 120,
                                            maxWidth: 'max-content',
                                        }}
                                        onChange={handleSortByChange}
                                        options={items}
                                    />
                                </Form.Item>
                            </Form>
                        </div>
                    </div>

                    <div className='container shop-details-product-container'>
                        {
                            shopDetails?.result?.length ?
                                <div className='shop-all-products'>
                                    {
                                        shopDetails?.result?.map(itm => {
                                            return <ProductCard
                                                isBlackBg={false}
                                                isBorder={false}
                                                data={itm}
                                                key={itm?.id}
                                            />
                                        })
                                    }
                                </div> :
                                <NoProduct />
                        }
                    </div>
                </div>
            </div>
        </Spin>
    );
};

export default ShopDetails;
