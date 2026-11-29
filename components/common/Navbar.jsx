'use client';

import { BlockOutlined, DownOutlined, FileDoneOutlined, HeartOutlined, LogoutOutlined, ShoppingCartOutlined, UserOutlined } from '@ant-design/icons';
import { Button, Dropdown, message, Space, Typography } from 'antd';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import NavbarCart from '../utils/NavbarCart';
import SearchAutocomplete from './SearchAutocomplete';
import { useAppContext } from '@/context/AppContext';
import axios from 'axios';
import { API_URL, MEDIA_BASE } from '@/constant/apiEndpoint';
import { useRouter } from 'next/navigation';
import Loading from '@/app/loading';
import ErrorPage from '@/app/error';

const Navbar = () => {
  const { isLoggedIn, fetchCartCount, commonData } = useAppContext();
  const [loading, setLoading] = useState(false);
  const router = useRouter();


  const logoutHandler = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
  
      const response = await axios.get(`${API_URL}user/logout`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
  
      if (response?.data?.status === 200) {
        message.success('Logout successful!');
        localStorage.removeItem('token');
        localStorage.removeItem('wishlist');
        fetchCartCount();
        router.push('/');
      } else {
        message.error(response?.data?.message || 'Logout failed. Please try again.');
      }
    } catch (error) {
      message.error(
        error.response?.data?.message || 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };
  
  
  

  const items = [
    {
      key: '1',
      label: <Link
        href={'/profile?tab=1'}
        style={{
          fontSize: '16px',
          padding: '6px 20px 6px 0'
        }}
      >Profile</Link>,
      icon: <UserOutlined/>,
    },
    {
      key: '2',
      label: <Link
        href={'/profile?tab=4'}
        style={{
          fontSize: '16px',
          padding: '6px 20px 6px 0'
        }}
      >Orders</Link>,
      icon: <ShoppingCartOutlined />,
    },
    {
      key: '3',
      label: <Link
        href={'/profile?tab=6'}
        style={{
          fontSize: '16px',
          padding: '6px 20px 6px 0'
        }}
      >Wish List</Link>,
      icon: <HeartOutlined />,
    },
    {
      key: '4',
      label: <Link
        href={'/profile?tab=7'}
        style={{
          fontSize: '16px',
          padding: '6px 20px 6px 0'
        }}
      >Compared List</Link>,
      icon: <BlockOutlined />,
    },
    {
      key: '5',
      label: <Link
        href={'/profile?tab=3'}
        style={{
          fontSize: '16px',
          padding: '6px 20px 6px 0'
        }}
      >Vouchers</Link>,
      icon: <FileDoneOutlined />,
    },
    {
      key: '6',
      label: <Typography.Text
        style={{
          fontSize: '16px',
          padding: '6px 20px 6px 0'
        }}
        onClick={logoutHandler}
      >Logout</Typography.Text>,
      icon: <LogoutOutlined />,
      isHide: isLoggedIn ? false : true
    },
    {
      key: '7',
      label: <Button
        onClick={()=> router.push('/login')}
        style={{
          background: 'black',
          color: 'white',
          width: '100%'
        }}
      >Log In</Button>,
      isHide: isLoggedIn ? true : false
    }
  ].filter(itm => !itm?.isHide).map(({ isHide, ...itm }) => itm)

  if(loading){
    return <Loading/>
  }



  return (
    <nav className='navbar'>
      <div className='container nav-container'>

        <Link href={'/'}><img src={commonData?.site_setting?.header_logo ? MEDIA_BASE + commonData.site_setting.header_logo : '/images/logo.png'} alt="Shobhaat" /></Link>

        <div className='nav-search-input-container'>
          <SearchAutocomplete/>
        </div>

        <div>
          <Dropdown
            menu={{
              items,
            }}
            trigger={'click'}
          >
            <div className='navbar-my-account-container'>
              <Space size={6}>
                <span className='navbar-my-account'>My Account</span>
                <UserOutlined className='navbar-my-account-icon' />
                <DownOutlined style={{ width: '12px', height: '12px' }} />
              </Space>
            </div>
          </Dropdown>
          <NavbarCart />
        </div>
      </div>

      {/* Second nav */}
      <div className='sub-nav-container-fluid'>
        <div className='container'>
          <div className='sub-nav-container'>
            {
              commonData?.header_links?.left?.concat(commonData?.header_links?.right)?.map(itm => {
                return <Link href={itm?.url === "/products/discover" ? "/products":itm?.url} key={itm?.id}>{itm?.title}</Link>
              })
            }
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;