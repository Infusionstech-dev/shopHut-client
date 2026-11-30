'use client';

import { useAppContext } from '@/context/AppContext';
import { Card, Spin, Tag, message } from 'antd';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import NoProduct from '../common/NoProduct';
import { API_URL } from '@/constant/apiEndpoint';
import { formatDate } from '@/utils/helper';

// "৳100 off", "10% off", "Free delivery", or "৳100 off + free delivery".
const voucherValue = (voucher) => {
    const off = voucher?.price > 0 ? (voucher?.type === 'percent' ? `${voucher.price}% off` : `৳${voucher.price} off`) : '';
    if (voucher?.freeShipping === true) return off ? `${off} + free delivery` : 'Free delivery';
    return off;
};

const Vouchers = () => {
    const router = useRouter();
    const { isLoggedIn } = useAppContext();
    const [vouchers, setVouchers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [copied, isCopied] = useState(false);

    useEffect(() => {
        const fetchVouchers = async () => {
            try {
                setLoading(true);
                // const token = localStorage.getItem('token');
                // if (!token) {
                //     router.push('/login');
                //     return;
                // }

                const response = await axios.get(
                    `${API_URL}user/user-vouchers`,
                    // {
                    //     headers: { Authorization: `Bearer ${token}` },
                    // }
                );

                if (response?.data?.success) {
                    // Every coupon usable now, whole (not paginated).
                    setVouchers(response.data.data || []);
                } else {
                    message.error('Failed to fetch vouchers.');
                }
            } catch (error) {
                message.error(
                    error.response?.data?.message || 'Something went wrong. Please try again.'
                );
            } finally {
                setLoading(false);
            }
        };

        fetchVouchers();
    }, [router, isLoggedIn]);

    const handleCopy = (code) => {
        navigator.clipboard.writeText(code)
            .then(() => {
                isCopied(true)
                message.success('Code copied to clipboard!');
            })
            .catch(() => {
                message.error('Failed to copy. Please try again.');
            });
    };

    return (
        <Card title="Voucher">
            <Spin spinning={loading}>
                {vouchers.length > 0 ? (
                    <ul style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '10px'
                    }}>
                        {vouchers?.map((voucher) => (
                            <div key={voucher?.id} className='voucher-card'>
                                <span style={{ fontSize: '16px', color: '#333' }}><b>{voucher?.title}</b></span>
                                <span style={{ fontSize: '18px' }}><b>{voucherValue(voucher)}</b></span>
                                <span id="code" style={{ fontSize: '13px' }}><b>{voucher?.code}</b></span>
                                <button style={{
                                    background: 'rgba(45, 70, 121, 0.3)',
                                    color: '#2D4679',
                                    border: 'none',
                                    padding: '7px 0',
                                    borderRadius: '6px',
                                    cursor: 'pointer'
                                }}
                                onClick={() => handleCopy(voucher?.code)}
                                >
                                    { copied ? "Copied" : "Copy" }
                                </button>

                                <span style={{ color: '#555' }}>Min spend <b>৳{voucher?.minSpend}</b></span>
                                <span style={{ color: "#A12321", fontSize: '13px' }}>Valid till {formatDate(voucher?.endTime)}</span>
                            </div>
                        ))}
                    </ul>
                ) : (
                    <NoProduct text="No voucher found" />
                )}
            </Spin>
        </Card>
    );
};

export default Vouchers;
