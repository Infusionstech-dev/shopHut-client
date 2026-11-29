import Breadcrumbs from '@/components/common/Breadcrumbs';
import React from 'react';
import { NAME } from '@/constant/apiEndpoint';

const page = () => {
    return (
        <div className='mini-container faq-container'>
            <Breadcrumbs title={'Faq'} />

            <div className='faq-inner-container'>
                <h4>Frequently asked questions <br /> Overview?</h4>
                <p>
                    {NAME} is a multi-vendor e-commerce CMS. The API is built with <b>Laravel, and the</b> admin panel and front end are built with <b>Nuxtjs</b>. For storing data, <b>MySQL</b> is being used. The performance of the site is super fast because of the advanced <b>caching</b> system. It is fully responsive and highly customizable. In the regular license, admin panel build files will not be found, which means you wont be able to customize any design of the admin panel. Frontend and API source code will be found in the package folder. You can customize the frontend and API as your requirements very easily. The admin panel source code will be found in the extended license. For any query, please contact our team for support at ....
                </p>
                <div>
                    <p>
                        <strong>Do we provide installation support to the users?</strong>
                    </p>
                    <p>Yes, we provide installation guides to the users with the packages.
                    </p>
                </div>
                <div>
                    <p>
                        <strong>Do we provide installation guides to users?</strong>
                    </p>
                    <p>Yes, we provide installation support to the users. Feel free to email us anytime.
                    </p>
                </div>
                <div>
                    <p>
                        <strong>How much time do we take to get back to the user?
                        </strong>
                    </p>
                    <p>We reply to users as soon as possible.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default page;