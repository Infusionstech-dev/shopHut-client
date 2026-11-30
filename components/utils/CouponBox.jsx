'use client';

import React, { useState } from 'react';
import axios from 'axios';
import { message } from 'antd';
import { API_URL } from '@/constant/apiEndpoint';

// The coupon field on the checkout pages. The backend checks the code against the cart lines
// being ordered (cart/apply-coupon) and checks it again when the order is placed.
// Plain elements on purpose: the checkout summary styles every div and span inside it.
const CouponBox = ({ cartIds, phone, coupon, onChange }) => {
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);

    const apply = async (event) => {
        event.preventDefault();
        if (!code.trim() || loading) return;
        setLoading(true);
        try {
            const response = await axios.post(`${API_URL}cart/apply-coupon`, {
                code: code.trim(),
                cart: cartIds,
                phone: phone || '',
            });
            onChange(response?.data?.data);
            setCode('');
            message.success(response?.data?.message || 'Coupon applied.');
        } catch (error) {
            message.error(error?.response?.data?.message || 'This coupon could not be applied.');
        } finally {
            setLoading(false);
        }
    };

    if (coupon) {
        return (
            <form className='coupon-box coupon-box--applied' onSubmit={(event) => event.preventDefault()}>
                <strong>{coupon.code}</strong>
                <em>{coupon.title}{coupon.freeShipping ? ' · free delivery' : ''}</em>
                <button type='button' onClick={() => onChange(null)}>Remove</button>
            </form>
        );
    }

    return (
        <form className='coupon-box' onSubmit={apply}>
            <input
                type='text'
                placeholder='Coupon code'
                aria-label='Coupon code'
                value={code}
                maxLength={40}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
            />
            <button type='submit' disabled={!code.trim() || loading}>{loading ? 'Checking…' : 'Apply'}</button>
        </form>
    );
};

export default CouponBox;
