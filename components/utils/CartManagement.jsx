'use client';

import { useAppContext } from '@/context/AppContext';
import { Button, Checkbox, Col, Form, message, Popconfirm, Radio, Row, Space, Spin } from 'antd';
import React, { useEffect, useState } from 'react';
import NoProduct from '../common/NoProduct';
import { calculateDiscount, getLocalToken, roundMoney } from '@/utils/helper';
import { API_URL, MEDIA_BASE } from '@/constant/apiEndpoint';
import { useRouter } from 'next/navigation';
import axios from 'axios';

const CartManagement = () => {
    const [form] = Form.useForm();
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [flashProduct, setFlashProduct] = useState([]);
    const { fetchCartCount } = useAppContext();

    const fetchCartItems = async () => {
        setLoading(true);
        try {
            const token = getLocalToken();
            const response = await axios.get(`${API_URL}cart/by-user?user_token=${token}`);
            setFlashProduct(response?.data?.data);
            // if (response?.data?.data?.length) {
            // }

        } catch (error) {
            message.error('Failed to load cart items. Please try again.');
            // console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCartItems();
    }, [router]);

    const quantityIncrementHandler = async (product) => {
        const data = {
            inventory_id: product?.inventory_id,
            product_id: product?.product_id,
            cart_id: product?.id,
            quantity: 1,
            user_token: getLocalToken(),
        };
        try {
            setLoading(true);
            const response = await axios.post(API_URL + "cart/action", data);

            if (response?.data?.data?.id) {
                fetchCartItems();
                fetchCartCount()
            }
        } catch (error) {
            message.error(error?.response?.data?.message || "Could not update the quantity. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const quantityDecrementHandler = async (product) => {
        const data = {
            inventory_id: product?.inventory_id,
            product_id: product?.product_id,
            cart_id: product?.id,
            quantity: -1,
            user_token: getLocalToken(),
        };
        try {
            setLoading(true);
            const response = await axios.post(API_URL + "cart/action", data);

            if (response?.data?.data?.id) {
                fetchCartItems();
                fetchCartCount()
            }
        } catch (error) {
            message.error(error?.response?.data?.message || "Could not update the quantity. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (flashProduct?.length) {
            // const allSelected = cartItems.every(item => item.checked);
            // setAllChecked(allSelected);

            const cartListID = flashProduct
                .map(itm => itm?.selected === 1 ? itm?.id : undefined)
                .filter(id => id !== undefined);

            form.setFieldValue('cartList', cartListID);
        }
    }, [flashProduct]);



    const allCheckHandler = async () => {
        const allValues = flashProduct.map((item) => item.id);
        const data = {
            checked: allValues,
            isBundle: false,
            unchecked: [],
            user_token: getLocalToken()
        };
        try {
            setLoading(true);
            const response = await axios.post(API_URL + "cart/change", data);
            if (response?.data?.data) {
                fetchCartItems();
            }
        } catch (error) {
            message.error("Failed to complete purchase. Please try again.");
            // console.error("API Error:", error);
        } finally {
            setLoading(false);
        }
    };

    const allDeCheckHandler = async () => {
        const allValues = flashProduct.map((item) => item.id);
        const data = {
            checked: [],
            isBundle: false,
            unchecked: allValues,
            user_token: getLocalToken()
        };
        try {
            setLoading(true);
            const response = await axios.post(API_URL + "cart/change", data);
            if (response?.data?.data) {
                fetchCartItems();
            }
        } catch (error) {
            message.error("Failed to complete purchase. Please try again.");
            // console.error("API Error:", error);
        } finally {
            setLoading(false);
        }
    };

    const deleteHandler = async (id) => {
        try {
            setLoading(true);
            const response = await axios.delete(`${API_URL}cart/delete/${id}?user_token=${getLocalToken()}`);
            

            if (response.status === 200) {
                message.success('Item deleted successfully.');
                fetchCartItems();
                fetchCartCount()
            } else {
                message.error('Failed to delete the item. Please try again.');
            }
        } catch (error) {
            // console.error('Delete API Error:', error);
            message.error('An error occurred while deleting the item.');
        } finally {
            setLoading(false);
        }
    };




    return (
        <section style={{ background: '#E5E4E2' }}>
            <Spin spinning={loading}>
                <div className='container cart-container'>
                    <div>
                        <div className='cart-header'>
                            <h5>Shopping cart</h5>
                            {
                                flashProduct && flashProduct.every(item => item.selected === 1)
                                    ? <span onClick={allDeCheckHandler}>Deselect all items</span>
                                    : <span onClick={allCheckHandler}>Select all items</span>
                            }
                        </div>
                        <div className='cart-items'>
                            {flashProduct?.length ? (
                                <Form form={form}>
                                    <Form.Item name={'cartList'}>
                                        <Checkbox.Group
                                            className='check'
                                            style={{ width: '100%' }}
                                            onChange={async (checkedValues) => {
                                                const allValues = flashProduct.map((item) => item.id);
                                                const unselectedValues = allValues.filter(id => !checkedValues.includes(id));

                                                const data = {
                                                    checked: checkedValues,
                                                    isBundle: false,
                                                    unchecked: unselectedValues,
                                                    user_token: getLocalToken()
                                                };
                                                try {
                                                    setLoading(true);
                                                    const response = await axios.post(API_URL + "cart/change", data);
                                                    if (response?.data?.data) {
                                                        fetchCartItems();
                                                    }
                                                } catch (error) {
                                                    message.error("Failed to complete purchase. Please try again.");
                                                    // console.error("API Error:", error);
                                                } finally {
                                                    setLoading(false);
                                                }
                                            }}
                                        >
                                            <Row gutter={[0, 24]}>
                                                {flashProduct?.map(itm => {
                                                    return (
                                                        <Col span={24} key={itm?.id}>
                                                            <Checkbox
                                                                value={itm?.id}
                                                                checked={itm?.selected === 1}
                                                            >
                                                                <div className='cart-item'>
                                                                    <div>
                                                                        <img src={MEDIA_BASE + itm?.flash_product?.image} />
                                                                    </div>
                                                                    <Space direction='vertical' className='cart-product-info'>
                                                                        <p>{itm?.flash_product?.title}</p>
                                                                        {itm?.options ? <span className='cart-item-options'>{itm.options}</span> : null}
                                                                        <Space className='cart-item-price-container4'>
                                                                            <strike>৳{itm?.flash_product?.selling}</strike>
                                                                            <span className='offered-price'>৳{itm?.flash_product?.offered}</span>
                                                                            <span className='discount-amount'>{calculateDiscount(itm?.flash_product?.selling, itm?.flash_product?.offered)}% Offer</span>
                                                                        </Space>
                                                                        <Space className='cart-item-action-container'>
                                                                            <Radio.Group>
                                                                                <Radio.Button
                                                                                    value="large"
                                                                                    onClick={() => quantityDecrementHandler(itm)}
                                                                                    disabled={itm?.quantity === 1}
                                                                                >-</Radio.Button>
                                                                                <Radio.Button value="default" style={{ color: 'black' }} disabled>{itm?.quantity}</Radio.Button>
                                                                                <Radio.Button
                                                                                    value="small"
                                                                                    onClick={() => quantityIncrementHandler(itm)}
                                                                                >+</Radio.Button>
                                                                            </Radio.Group>
                                                                            <Popconfirm
                                                                                title="Delete product"
                                                                                description="Are you sure to delete this product?"
                                                                                onConfirm={()=>deleteHandler(itm?.id)}
                                                                                // onCancel={cancel}
                                                                                okText="Yes"
                                                                                cancelText="No"
                                                                            >
                                                                                <Button>Delete</Button>
                                                                            </Popconfirm>
                                                                        </Space>
                                                                    </Space>
                                                                    <Space direction='vertical' size={0} className='cart-item-calculate'>
                                                                        <span><b>৳{itm?.flash_product?.offered}</b></span>
                                                                        <span>x {itm?.quantity}</span>
                                                                    </Space>
                                                                </div>
                                                            </Checkbox>
                                                        </Col>
                                                    );
                                                })}
                                            </Row>
                                        </Checkbox.Group>
                                    </Form.Item>
                                </Form>
                            ) : (
                                <div className='container'>
                                    <NoProduct text="No cart item found" />
                                </div>
                            )}
                        </div>
                        <div className='cart-bottom'>
                            <h5>Subtotal ({flashProduct?.filter(item => item.selected === 1).length} items)</h5>
                            <span>
                                <b>৳{
                                    roundMoney(flashProduct.filter(item => item.selected === 1).reduce((total, item) => total + (item?.quantity * item?.flash_product?.offered), 0))
                                }</b>
                            </span>
                        </div>
                    </div>
                    <div>
                        <h5>Checkout</h5>
                        <div>
                            <span>Subtotal ({flashProduct?.filter(item => item.selected === 1).length} items)</span>
                            <span style={{ textAlign: 'right' }}>
                                <b>৳{
                                    roundMoney(flashProduct.filter(item => item.selected === 1).reduce((total, item) => total + (item?.quantity * item?.flash_product?.offered), 0))
                                }</b>
                            </span>
                            <p></p>
                            <span>Total</span>
                            <span style={{ textAlign: 'right' }}>
                                <b>৳{
                                    roundMoney(flashProduct.filter(item => item?.selected === 1).reduce((total, item) => total + (item?.quantity * item?.flash_product?.offered), 0))
                                }</b>
                            </span>
                            <Button
                                style={{
                                    background: flashProduct.some(item => item.selected === 1) ? 'black' : 'rgba(0, 0, 0, 0.3)',
                                    color: 'white',
                                    opacity: flashProduct.some(item => item?.selected === 1) ? 1 : 0.9,
                                    gridColumn: 'span 2',
                                    padding: '18px',
                                    marginTop: '12px',
                                    cursor: flashProduct.some(item => item.selected === 1) ? 'pointer' : 'not-allowed',
                                }}
                                disabled={!flashProduct.some(item => item.selected === 1)}
                                onClick={() => router.push('/shipping')}
                            >
                                Proceed To Checkout
                            </Button>

                        </div>
                        {flashProduct.some(item => item.selected === 1) ?
                            <div className='cart-savings-notification'>
                                <span>Your total saving amount on this order</span>
                                <span>
                                    <b>৳{roundMoney(
                                        flashProduct.filter(item => item?.selected === 1).reduce((total, item) => total + (item?.quantity * item?.flash_product?.selling), 0) -
                                        flashProduct.filter(item => item?.selected === 1).reduce((total, item) => total + (item.quantity * item?.flash_product?.offered), 0)
                                    )}</b>
                                </span>
                            </div> : ""
                        }
                    </div>
                </div>
            </Spin>
        </section>
    );
};

export default CartManagement;
