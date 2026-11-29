'use client';

import { useAppContext } from '@/context/AppContext';
import { ShoppingCartOutlined } from '@ant-design/icons';
import { Badge } from 'antd';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';

const NavbarCart = () => {
    const { cartCount } = useAppContext();

    return (
        <div>
            <Link
                href={'/cart'}
                style={{
                    textDecoration: 'none',
                    color: 'black'
                }}
            >
                <Badge count={cartCount} style={{ background: 'black' }}>
                    <ShoppingCartOutlined style={{ fontSize: '20px', marginRight: '5px' }} />
                </Badge>
                    <span>Cart</span>
            </Link>
        </div>
    );
};

export default NavbarCart;