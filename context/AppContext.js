
'use client';

import { createContext, useState, useContext, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import axios from 'axios';
import { message } from 'antd';
import { API_URL, USE_MOCK } from '@/constant/apiEndpoint';
import { getLocalToken } from '@/utils/helper';
import { getAccessToken, isAuthRequest, refreshSession, setAccessToken, signOut } from '@/utils/auth';
import { installMockApi } from '@/mock/adapter';

if (USE_MOCK) {
  installMockApi();
}

// Told when a refresh fails in the middle of the visit (the session expired or was signed out
// elsewhere), so the shop shows the customer as signed out. Set by AppProvider.
let onSessionLost = null;

// Every call to the API:
// - is sent with credentials, so the browser can send and receive the refresh cookie;
// - carries the browser's guest token in the X-User-Token header (it owns the cart and guest
//   orders; v2 never takes it from the URL);
// - carries the signed-in customer's access token, which lives in memory (utils/auth.js), so the
//   backend can link orders to the account and show them on any device.
axios.interceptors.request.use((config) => {
  if (typeof window === 'undefined' || !config.url?.startsWith(API_URL)) return config;
  config.withCredentials = true;
  if (!config.headers.has('X-User-Token')) {
    config.headers.set('X-User-Token', getLocalToken());
  }
  const token = getAccessToken();
  if (token && !config.headers.has('Authorization')) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

// A 401 from the API means the access token has expired (it lasts 15 minutes): refresh once and
// repeat the request. Requests failing at the same moment wait for the same refresh. If the refresh
// fails too, the customer is signed out, and the request fails as it did. Sign-in and the other
// auth endpoints are left alone: their 401 means a wrong password, or no session.
axios.interceptors.response.use(undefined, async (error) => {
  const config = error?.config;
  const expired = error?.response?.status === 401 && config?.url?.startsWith(API_URL);
  if (!expired || isAuthRequest(config.url) || config._retried) throw error;

  config._retried = true;
  const user = await refreshSession();
  if (!user) {
    onSessionLost?.();
    throw error;
  }
  config.headers.set('Authorization', `Bearer ${getAccessToken()}`);
  return axios(config);
});

const AppContext = createContext();

export const useAppContext = () => {
  return useContext(AppContext);
};

export const AppProvider = ({ children }) => {
  // The admin panel (/admin) has its own login and data: skip the shop's here.
  const isAdmin = usePathname()?.startsWith('/admin');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  // false until the first refresh has answered: nothing that depends on who is signed in (the
  // profile page, the sign-in redirect) should act before then.
  const [authReady, setAuthReady] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [userData, setUserData] = useState(null);
  const [wishList, setWishList] = useState([]);
  const [commonData, setCommonData] = useState(null);

  // The customer from a sign-in or refresh answer ({ id, email, name, role }), or null for a guest.
  const applyUser = (user) => {
    if (user) {
      setIsLoggedIn(true);
      setUserData({ email: user.email, name: user.name });
    } else {
      setIsLoggedIn(false);
      setUserData(null);
      setWishList([]);
      localStorage.removeItem('wishlist');
    }
  };

  // For sign-in, sign-up, verify and a password change: they answer { accessToken, user } and set
  // the refresh cookie.
  const signIn = ({ accessToken, user }) => {
    setAccessToken(accessToken);
    applyUser(user);
  };

  // Signs this browser out (the refresh cookie is revoked and cleared) and forgets the customer.
  const signOutUser = async () => {
    try {
      await signOut();
    } catch (error) {
      // Signed out on this side anyway.
    }
    applyUser(null);
  };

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

  // Kept under this name for the pages that call it after changing the cart.
  const fetchCartCount = () => fetchCartItems();

  const fetchWishlist = async () => {
    if (!isLoggedIn) {
      // Signed out: forget the previous account's wishlist.
      setWishList([]);
      return;
    }
    try {
      // The whole wishlist in data, newest first: [{ id, productId, product }].
      const response = await axios.get(`${API_URL}user/wishlist/all`);
      if (response?.data?.success) {
        setWishList(response.data.data.map(item => item.productId));
      }
    } catch (error) {
      // The wishlist marks are a nicety; the page works without them.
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
    onSessionLost = () => applyUser(null);
    return () => {
      onSessionLost = null;
    };
  }, []);

  // Once per page load: the refresh cookie says whether someone is signed in.
  useEffect(() => {
    if (isAdmin) return;
    refreshSession()
      .then(applyUser)
      .finally(() => setAuthReady(true));
    fetchData();
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin || !authReady) return;
    fetchCartItems();
    fetchWishlist();
  }, [isLoggedIn, isAdmin, authReady]);

  return (
    <AppContext.Provider
      value={{
        isLoggedIn,
        authReady,
        signIn,
        signOutUser,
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
