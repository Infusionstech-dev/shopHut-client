'use client';

import React, { useEffect } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import { getLocalToken } from '@/utils/helper';

// Google login no longer comes back with a token in the address: the backend sets the refresh
// cookie, and the refresh on page load (context/AppContext.js) signs the customer in.
const Layout = ({children}) => {
    useEffect(()=>{
        // Make sure this browser has its guest token before anything is added to the cart.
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
