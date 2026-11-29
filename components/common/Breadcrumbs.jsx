import Link from 'next/link';
import React from 'react';

const Breadcrumbs = ({ title, url }) => {
    return (
        <div className='breadcrumb-container'>
            <Link href={'/'}>Home</Link>
            <i className='icon icon-right'></i>
            <span>{title}</span>
        </div>
    );
};

export default Breadcrumbs;