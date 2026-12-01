'use client';

import { MEDIA_BASE } from '@/constant/apiEndpoint';
import { useAppContext } from '@/context/AppContext';
import Link from 'next/link';
import React from 'react';

const Footer = () => {

    const { commonData } = useAppContext();


    return (
        <footer className='footer-container'>
            <div className='footer-logo-container'>
                <div>
                    <img src={commonData?.siteSetting?.footerLogo ? MEDIA_BASE + commonData.siteSetting.footerLogo : '/images/logo.png'} alt="Logo" />
                </div>
                <div className='container'>
                    <img src="/images/payment.svg" alt="payment" />
                </div>
            </div>

            <div
                className='footer-container-fluid'
                style={{
                    background: 'url("/images/footer.svg")',
                    backgroundRepeat: 'repeat',
                    backgroundSize: 'fill',
                    backgroundSize: "28px 28px"
                }}
            >
                <div className='container footer-container'>
                    <div>
                        <h5>Important Links</h5>
                        {
                            commonData?.services?.map(itm => {
                                return <Link href={`/page/${itm?.slug}`} key={itm?.id}>{itm?.title}</Link>
                            })
                        }
                    </div>
                    <div>
                        <h5>About</h5>
                        {
                            commonData?.about?.map(itm => {
                                return <Link key={itm?.id} href={`/page/${itm?.slug}`}>{itm?.title}</Link>
                            })
                        }
                    </div>
                    <div>
                        <h5>Category</h5>
                        {
                            commonData?.payment?.map(itm => {
                                return (
                                    <span key={itm?.id}>
                                    <img alt=""
                                        src={MEDIA_BASE+itm?.image}
                                        style={{
                                            width: '20px',
                                            height: '20px',
                                            marginRight: '5px'
                                        }}
                                    />
                                    <Link href={`/products?category=${itm?.link?.split('/')[2]}`}>{itm?.title}</Link>
                                </span>
                                )
                            })
                        }
                    </div>
                    <div>
                        <h5>Social</h5>
                        {
                            commonData?.social?.map(itm => {
                                return (
                                    <span key={itm?.id}>
                                    <img alt=""
                                        src={MEDIA_BASE+itm?.image}
                                        style={{
                                            width: '20px',
                                            height: '20px',
                                            marginRight: '5px',
                                        }}
                                    />
                                    <Link href={itm?.link}>{itm?.title}</Link>
                                </span>
                                )
                            })
                        }
                    </div>
                </div>
                <p>© 2026 - {commonData?.siteSetting?.copyrightText}</p>
            </div>
        </footer>
    );
};

export default Footer;