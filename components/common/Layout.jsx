'use client';

import React, { useEffect } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import { getLocalToken } from '@/utils/helper';
import { useAppContext } from '@/context/AppContext';
import { useRouter } from 'next/navigation';

const Layout = ({children}) => {
    const router = useRouter();
    const { setIsLoggedIn } = useAppContext();

    const handleRedirect = () => {
        const queryParams = new URLSearchParams(window.location.search);
        const token = queryParams.get('token');
        const email = queryParams.get('email');
    
        if (token && email) {
          localStorage.setItem('token', token);
          setIsLoggedIn(true);
          router.push('/');
        }
      };

    useEffect(()=>{
        handleRedirect();
        getLocalToken();
    },[])

    return (
        <div>
            <main
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    // rowGap: '10px',
                    minHeight: '100vh',
                    // backgroundColor: '#E5E4E2'
                }}>
                <Navbar />
                <section
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        flexGrow: '1',
                        // background: '#E5E4E2'
                    }}
                >
                    {children}
                </section>
                <Footer />
            </main>
        </div>
    );
};

export default Layout;