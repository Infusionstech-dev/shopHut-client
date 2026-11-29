
'use client';

import { createContext, useState, useContext, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import axios from 'axios';
import { message } from 'antd';
import { API_URL, USE_MOCK } from '@/constant/apiEndpoint';
import { getLocalToken } from '@/utils/helper';
import { installMockApi } from '@/mock/adapter';

if (USE_MOCK) {
  installMockApi();
}

// Send the signed-in user's token with every API call so the backend can link
// orders to the account (and show them on any device).
axios.interceptors.request.use((config) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (token && config.url?.startsWith(API_URL) && !config.headers.has('Authorization')) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

const AppContext = createContext();

export const useAppContext = () => {
  return useContext(AppContext);
};

export const AppProvider = ({ children }) => {
  // The admin panel (/admin) has its own login and data: skip the shop's here.
  const isAdmin = usePathname()?.startsWith('/admin');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [userData, setUserData] = useState(null);
  const [wishList, setWishList] = useState([]);
  const [commonData, setCommonData] = useState(null);


  const fetchCartItems = async () => {
    try {
        const token = getLocalToken();
        const response = await axios.get(`${API_URL}cart/by-user?user_token=${token}`);
        setCartCount(response?.data?.data?.length)

    } catch (error) {
        message.error('Failed to load cart items. Please try again.');
        // console.error(error);
    } finally {
    }
};

  const fetchCartCount = async () => {
    fetchCartItems()
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}user/profile?user_token=${getLocalToken()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const { cart_count, is_logged_in, name, email } = response.data.data;
      // setCartCount(cart_count || 0);
      if (is_logged_in) {
        setIsLoggedIn(true)
      } else {
        localStorage.removeItem('token');
        setIsLoggedIn(false)
      }
      setUserData({
        email,
        name
      })
    } catch (error) {
      // console.error('Error fetching cart count:', error);
    }
  };

  const fetchWishlist = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const response = await axios.get(
          `${API_URL}user/wishlist/all?time_zone=Asia%2FDhaka&order_by=created_at&type=desc&page=1`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (response.status === 200) {
          const wishlistData = response?.data?.data?.data?.map(item => item.product_id) || [];
          setWishList(wishlistData);

        } else {
          // message.error('Failed to fetch wishlist.');
        }
      } catch (error) {
        // message.error(
        //   error.response?.data?.message || 'Something went wrong. Please try again.'
        // );
      }
    } else {
      // Signed out: forget the previous account's wishlist.
      setWishList([]);
    }
  };

  const fetchData = async () => {
    try {
      const response = await axios.get(`${API_URL}common`);
      setCommonData(response?.data?.data);
    } catch (err) {
      // setError(err.message);
    } finally {
      // setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) return;
    fetchCartCount();
    fetchWishlist();
    fetchData();
  }, [isLoggedIn, isAdmin]);

  return (
    <AppContext.Provider
      value={{
        isLoggedIn,
        setIsLoggedIn,
        cartCount,
        fetchCartCount,
        setUserData,
        userData,
        setWishList,
        wishList,
        commonData
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
