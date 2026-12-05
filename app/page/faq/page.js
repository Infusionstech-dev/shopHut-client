import Breadcrumbs from '@/components/common/Breadcrumbs';
import React from 'react';
import Link from 'next/link';
import { NAME } from '@/constant/apiEndpoint';

// Questions shoppers ask. Each answer states what the shop does today: keep it in step with checkout
// (cash on delivery only, a delivery charge per area), DELIVERY_DAYS in utils/helper.js, the cancel
// rule in components/utils/MyOrder.jsx and the return window on the refund policy page.
const page = () => {
    return (
        <div className='mini-container faq-container'>
            <Breadcrumbs title={'Faq'} />

            <div className='faq-inner-container'>
                <h4>Frequently asked questions</h4>
                <p>
                    {NAME} is an online shop in Bangladesh for electronics, fashion, home and kitchen, health and
                    beauty and more. Here are the answers to the questions we hear most often.
                </p>
                <div>
                    <p>
                        <strong>How do I place an order?</strong>
                    </p>
                    <p>
                        Add the products you want to your cart, open the cart and select them, then fill in your name,
                        phone number and address and confirm the order. The <Link href='/page/help'>Help</Link> page
                        walks through every step.
                    </p>
                </div>
                <div>
                    <p>
                        <strong>Do I need an account to order?</strong>
                    </p>
                    <p>
                        No, you can order as a guest. With an account you can see all your orders in one place under
                        My Account, and cancel an order there while it can still be cancelled.
                    </p>
                </div>
                <div>
                    <p>
                        <strong>How can I pay?</strong>
                    </p>
                    <p>
                        For now we take cash on delivery: you pay the delivery person when your order arrives. All
                        prices are in Bangladeshi Taka (BDT) and include VAT.
                    </p>
                </div>
                <div>
                    <p>
                        <strong>How much does delivery cost?</strong>
                    </p>
                    <p>
                        The delivery charge depends on where you live, for example inside or outside Dhaka city. You
                        pick your area at checkout and see the charge before you confirm the order. You pay it once
                        per order, however many products you buy. Some coupons waive it.
                    </p>
                </div>
                <div>
                    <p>
                        <strong>How long does delivery take?</strong>
                    </p>
                    <p>
                        Each product page shows an estimated delivery date. Most orders arrive within a few days.
                    </p>
                </div>
                <div>
                    <p>
                        <strong>How do I track my order?</strong>
                    </p>
                    <p>
                        Open <Link href='/track-order'>Track Order</Link> and enter your order number (for example
                        20230704N2H5X2). You will see where your order is: Pending, Confirmed, Picked up, On the way or
                        Delivered.
                    </p>
                </div>
                <div>
                    <p>
                        <strong>Can I cancel my order?</strong>
                    </p>
                    <p>
                        Yes, until it has been picked up for delivery. Open the order under My Account and cancel it
                        there, or contact us.
                    </p>
                </div>
                <div>
                    <p>
                        <strong>Can I use a coupon?</strong>
                    </p>
                    <p>Yes. Enter the coupon code at checkout and the discount is taken off before you confirm.</p>
                </div>
                <div>
                    <p>
                        <strong>What if a product arrives damaged, wrong or incomplete?</strong>
                    </p>
                    <p>
                        Ask for a return within seven days of delivery. The{' '}
                        <Link href='/page/refund-policy'>Refund Policy</Link> explains which products can be returned
                        and how refunds work.
                    </p>
                </div>
                <div>
                    <p>
                        <strong>How do I contact you?</strong>
                    </p>
                    <p>
                        Use the <Link href='/page/contact'>Contact</Link> page and we will get back to you as soon as
                        we can.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default page;
