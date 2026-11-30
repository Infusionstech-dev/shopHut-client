'use client';

import React, { useEffect, useState } from 'react';
import Hero from '@/components/Home/Hero';
import { API_URL, MEDIA_BASE } from '@/constant/apiEndpoint';
import FeatureBrands from '@/components/Home/FeatureBrands';
import TopSellingProducts from '@/components/Home/TopSellingProducts';
import DailyDiscover from '@/components/Home/DailyDiscover';
import Link from 'next/link';
import ProductsSlider from '@/components/Home/ProductsSlider';
import TrendingProductsSlider from '@/components/Home/TrendingProductsSlider';
import Layout from '@/components/common/Layout';
import axios from 'axios';
import { Spin } from 'antd';
import Loading from '@/app/loading';
import ErrorPage from '@/app/error';
import { useAppContext } from '@/context/AppContext';

const Home = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { commonData } = useAppContext();

        // Initialize Facebook Pixel
        useEffect(() => {
            if (commonData?.setting?.pixelId) {
                const pixelId = commonData?.setting?.pixelId;
    
                // Dynamically add the Pixel script
                !(function (f, b, e, v, n, t, s) {
                    if (f.fbq) return;
                    n = f.fbq = function () {
                        n.callMethod
                            ? n.callMethod.apply(n, arguments)
                            : n.queue.push(arguments);
                    };
                    if (!f._fbq) f._fbq = n;
                    n.push = n;
                    n.loaded = !0;
                    n.version = '2.0';
                    n.queue = [];
                    t = b.createElement(e);
                    t.async = !0;
                    t.src = `https://connect.facebook.net/en_US/fbevents.js`;
                    s = b.getElementsByTagName(e)[0];
                    s.parentNode.insertBefore(t, s);
                })(window, document, 'script');
    
                // Initialize the Pixel
                fbq('init', pixelId);
                fbq('track', 'PageView');
            }
        }, [commonData?.setting?.pixelId]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await axios.get(`${API_URL}home`);
                setData(response.data);
            } catch (err) {
                setError(err.message || 'Failed to fetch data');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if(loading){
        return <Loading/>
    }
    if (error) {
        return <ErrorPage/>;
      }

    return (
        <Layout>
                <main style={{ background: '#E5E4E2', padding: '15px 0 30px 0' }}>
                    <div
                        className='container'
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            rowGap: '20px'
                        }}
                    >
                        <Hero data={data?.data?.slider} />
                        <ProductsSlider
                            data={data?.data?.collections[0]}
                            title={data?.data?.collections[0]?.title}
                            showAllLink={`${data?.data?.collections[0]?.slug}?collections=${data?.data?.collections[0]?.id}`}
                        />
                        <TrendingProductsSlider
                            data={data?.data?.collections[1]}
                            title={data?.data?.collections[1]?.title}
                            showAllLink={`${data?.data?.collections[1]?.slug}?collections=${data?.data?.collections[1]?.id}`}
                        />
                        <FeatureBrands data={data?.data?.featuredBrands} banner={data?.data?.banners[0]} />
                        <TopSellingProducts data={data?.data?.collections[2]} />
                        <div>
                            <img
                                src={MEDIA_BASE + data?.data?.banners[1]?.image}
                                alt='Banner'
                                style={{
                                    width: '100%',
                                    height: 'auto',
                                    objectFit: 'cover'
                                }}
                                className='radius'
                            />
                        </div>
                        <DailyDiscover data={data?.data?.collections[0]} />
                        <div className='show-more-btn'>
                            <Link href={'/products'}>Show More</Link>
                        </div>
                        <div>
                            <img
                                src={MEDIA_BASE + data?.data?.banners[2]?.image}
                                alt='Banner'
                                style={{
                                    width: '100%',
                                    height: 'auto',
                                    objectFit: 'cover'
                                }}
                                className='radius'
                            />
                        </div>
                    </div>
                </main>
        </Layout>
    );
};

export default Home;
