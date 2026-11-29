import Breadcrumbs from '@/components/common/Breadcrumbs';
import React from 'react';
import { FRONTEND_URL, NAME } from '@/constant/apiEndpoint';

const page = () => {
    return (
        <div className='mini-container about-container'>
            <Breadcrumbs title={'About'} />

            <div className='about-inner-container'>
                <h4>About {NAME}?</h4>
                <p>Greetings from {NAME}. These terms and conditions govern your access to and use of {NAME} and all of its associated sub-areas, destinations, mobile applications, services, and equipment. We are an online commercial center. By using the site, you agree to be bound by these terms and conditions and declare that you understand and accept them. Your use of the site indicates that you accept these terms, and using the site constitutes acceptance of this User Agreement. {NAME} is the owner and operator of this website.

                    <br /> And this is our official website link: {FRONTEND_URL}
                    <br />
                    <br />
                    The site retains the right to amend, modify, add to, or remove portions of these terms and conditions at any time and without prior notice. When changes are put on the site and no further notification is given, they are considered successful. Please review these terms and conditions regularly for updates, if its not too much effort. When modifications to the Terms and Conditions of Use are presented, your continued use of the site indicates your acceptance of those changes. The orders are subject to availability of stock. If there is any problem with stock, then the order can be canceled at any time, irrespective of its duration. Also, if you are facing any trouble related to our product or have any issues, feel free to go to our contact page and claim your problem, We are always ready to solve any kind of issue by that time.
                    <br />
                    <br />
                    The merchant selling the item or providing the administration records all expenses on the site in Bangladeshi Taka (BDT), including VAT. Items in your shopping cart will always reflect the most recent value displayed on the item detail page. If its not too much trouble, take notice that this price can be different from what the item originally appeared to be worth when you placed it in your truck. Its value vanished at that time when you put it in your truck. Additionally, its possible that an items price will decrease between the time you put it in your bin and the time you purchase it.
                    <br />
                    <br />
                    Stay connected with {NAME} and Happy Shopping!
                </p>
            </div>
        </div>
    );
};

export default page;