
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

// Every call to the API carries the browser's guest token in the X-User-Token header (it owns the
// cart and guest orders; v2 never takes it from the URL), and the signed-in user's token so the
// backend can link orders to the account (and show them on any device).
axios.interceptors.request.use((config) => {
  if (typeof window === 'undefined' || !config.url?.startsWith(API_URL)) return config;
  if (!config.headers.has('X-User-Token')) {
    config.headers.set('X-User-Token', getLocalToken());
  }
  const token = localStorage.getItem('token');
  if (token && !config.headers.has('Authorization')) {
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
        const response = await axios.get(`${API_URL}cart/by-user`);
        setCartCount(response?.data?.data?.length || 0)

    } catch (error) {
        message.error('Failed to load cart items. Please try again.');
        // console.error(error);
    } finally {
    }
};

  const fetchCartCount = async () => {
    fetchCartItems()
    try {
      // The signed-in customer ({ id, email, name, role }), or null for a guest.
      const response = await axios.get(`${API_URL}user/profile`);
      const user = response?.data?.data;
      if (user) {
        setIsLoggedIn(true)
        setUserData({ email: user.email, name: user.name })
      } else {
        localStorage.removeItem('token');
        setIsLoggedIn(false)
        setUserData(null)
      }
    } catch (error) {
      // console.error('Error fetching cart count:', error);
    }
  };

  const fetchWishlist = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        // The whole wishlist in data, newest first: [{ id, productId, product }].
        const response = await axios.get(`${API_URL}user/wishlist/all`);

        if (response?.data?.success) {
          const wishlistData = response.data.data.map(item => item.productId);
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
