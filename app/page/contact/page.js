import Breadcrumbs from '@/components/common/Breadcrumbs';
import Contact from '@/components/Input/Contact';
import React from 'react';

const page = () => {
    return (
        <div className='mini-container contact-container'>
            <Breadcrumbs title='Contact' />
            <div className='contact-title'>
                <h5>Love to hear from you</h5>
                <p>Feel free to contact us. We will get back to as soon as we can.</p>
            </div>
            <Contact/>
        </div>
    );
};

export default page;