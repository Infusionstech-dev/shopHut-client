import Breadcrumbs from '@/components/common/Breadcrumbs';
import React from 'react';
import { NAME } from '@/constant/apiEndpoint';

const page = () => {
    return (
        <div className='mini-container help-container'>
            <Breadcrumbs title={'Help'} />

            <div className='help-inner-container'>
                <span className='help-title'>
                    Using {NAME}, making an order is similar to placing a {"piece of product."} Simply adhere to the few easy instructions listed below:
                </span>
                <p>
                    Find your desired product on our {NAME} website or app.
                    <br />
                    From the product page, click on <b>Buy Now</b> if you just want a single product to order
                    <br />
                    Click on <b>Add To Cart</b> if you want to add more products to the cart.
                    <br />
                    After adding all of your desired products to your cart, Go to the cart and select the products you want to order.
                    <br />
                    Then fill your <b>Details</b>
                    <br />
                    Click on the <b>Proceed to Checkout</b> button
                    <br />
                    Select your desired delivery option (home delivery or pickup location) and, if applicable, apply any coupons or promo codes.
                    <br />
                    Click the {"Proceed to Pay"} button to start the payment process. Click <b>Confirm order</b> after choosing a payment method.
                    <br />
                    <br />
                    You will receive a confirmation notification through the app and via SMS or email to confirm that the order was successfully placed after confirming it and completing the payment.
                </p>
            </div>
        </div>
    );
};

export default page;