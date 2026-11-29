'use client';

import { API_URL, MEDIA_BASE } from '@/constant/apiEndpoint';
import { calculateDiscount } from '@/utils/helper';
import { CloseOutlined, SyncOutlined } from '@ant-design/icons';
import { message, Spin } from 'antd';
import axios from 'axios';
import Link from 'next/link';
import React, { useState } from 'react';
import { Rating } from 'react-simple-star-rating';

const ProductCard = ({ data, isBorder = false, isBlackBg = false, isCompared = false, removeFromCompare=null }) => {
    const [loading, setLoading] = useState(false);

    const addToCompare = async (product_id) => {

        setLoading(true)
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                message.error('You are not logged in. Please log in to add items to your compare list.');
                return;
            }

            const response = await axios.post(
                `${API_URL}user/compare-list/action`,
                { product_id },
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );

            // The button adds or removes; the response lists what is in the compare list now.
            if (response?.data.status === 200) {
                if (response?.data?.data?.includes(product_id)) {
                    message.success('Product added to compare list successfully.');
                } else {
                    message.info('Product removed from compare list.');
                }
            }
            else {
                message.error('Failed to add product to compare list. Please try again.');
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
        loading ?
        <Link href={`/products/details?product_id=${data?.id}`} style={{ height: '100%' }}>
            <Spin spinning={loading}>
            <div
                className={isBlackBg ? 'product-card-container-black product-card-2' : 'product-card-container product-card-2'}
            style={{
                border: isBorder ? "2px solid black" : "none"
            }}
            >
                <div>
                    <img
                        src={MEDIA_BASE + data?.image}
                        alt={data?.title}
                    />
                </div>
                <div className='second'>
                    <p className='product-title'>{data?.title}</p>
                    <div>
                        <Rating
                            initialValue={data?.rating || 0}
                            readonly
                            fillColor='yellow'
                            size={16}
                            allowFraction={true}
                            iconsCount={5}
                        />
                        <span style={{ whiteSpace: 'nowrap' }}>{data?.rating} Reviews</span>
                    </div>
                    <div>
                        <strike className='strike'>৳{data?.selling}</strike>
                        <span className='product-price'>৳{data?.offered}</span>
                        <span>{calculateDiscount(data?.selling, data?.offered)}%</span>
                    </div>
                </div>
                {
                    data?.badge ?
                        <span className='product-badge' style={{ background: isBlackBg ? 'red' : 'black' }}>{data?.badge}</span> :
                        ''
                }
               <SyncOutlined onClickCapture={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    addToCompare(data?.id);
                }}  className='compare-icon' />
            </div>
            </Spin>
        </Link> :
        <Link href={`/products/details?product_id=${data?.id}`} style={{ height: '100%' }}>
            {/* <Spin spinning={loading}> */}
            <div
                className={isBlackBg ? 'product-card-container-black product-card-2' : 'product-card-container product-card-2'}
            style={{
                border: isBorder ? "2px solid black" : "none"
            }}
            >
                <div>
                    <img
                        src={MEDIA_BASE + data?.image}
                        alt={data?.title}
                    />
                </div>
                <div className='second'>
                    <p className='product-title'>{data?.title}</p>
                    <div>
                        <Rating
                            initialValue={data?.rating || 0}
                            readonly
                            fillColor='yellow'
                            size={16}
                            allowFraction={true}
                            iconsCount={5}
                        />
                        <span style={{ whiteSpace: 'nowrap' }}>{data?.rating} Reviews</span>
                    </div>
                    <div>
                        <strike className='strike'>৳{data?.selling}</strike>
                        <span className='product-price'>৳{data?.offered}</span>
                        <span>{calculateDiscount(data?.selling, data?.offered)}%</span>
                    </div>
                </div>
                {
                    data?.badge ?
                        <span className='product-badge' style={{ background: isBlackBg ? 'red' : 'black' }}>{data?.badge}</span> :
                        ''
                }
                {
                    isCompared ?
                    <CloseOutlined onClickCapture={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        if(isCompared){
                            removeFromCompare(data?.id);
                        }
                    }}  className='compare-icon' /> :
                    <SyncOutlined onClickCapture={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        addToCompare(data?.id);
                    }}  className='compare-icon' />
                }

            </div>
            {/* </Spin> */}
        </Link>
    );
};

export default ProductCard;