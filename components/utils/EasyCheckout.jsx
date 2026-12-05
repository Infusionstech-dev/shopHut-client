'use client';

import { useAppContext } from '@/context/AppContext';
import { Button, Checkbox, Col, Form, Input, message, Radio, Row, Space, Spin } from 'antd';
import React, { useEffect, useState } from 'react';
import NoProduct from '../common/NoProduct';
import { calculateDiscount, hasDiscount, roundMoney } from '@/utils/helper';
import { API_URL, MEDIA_BASE } from '@/constant/apiEndpoint';
import { CheckCircleFilled, PhoneOutlined, UserOutlined, WhatsAppOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import CouponBox from './CouponBox';

const DEFAULT_SHIPPING_CHARGE = { M: 70, C: 90, A: 130 };

const EasyCheckout = () => {
    const [addressForm] = Form.useForm();
    const [area, setArea] = useState("M");
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [flashProduct, setFlashProduct] = useState([]);
    const [coupon, setCoupon] = useState(null);
    const { fetchCartCount } = useAppContext();

    // Delivery charge for the chosen area, as configured in the backend.
    const shippingPlaces = flashProduct[flashProduct?.length - 1]?.flashProduct?.shippingRule?.shippingPlaces;
    const shippingCharge = +(shippingPlaces?.find(itm => itm?.state === area)?.price ?? DEFAULT_SHIPPING_CHARGE[area]);

    // "Buy now" checks out the last cart line. A coupon takes money off it, and may waive delivery.
    const line = flashProduct[flashProduct?.length - 1];
    const subtotal = line?.flashProduct?.id ? line.flashProduct.offered * line.quantity : 0;
    const delivery = line?.flashProduct?.id ? (coupon?.freeShipping ? 0 : shippingCharge) : 0;
    const discount = coupon ? +coupon.discount : 0;

    const handleValueChange = (e) => {
        if (e?.area) {
            setArea(e.area); // M: inside Dhaka, C: near Dhaka, A: outside Dhaka
        }
    };

    const handleOrderConfirmation = () => {
        addressForm.validateFields().then((addressValues) => {
            // "Buy now" checks out the last cart line only.
            const { id, flashProduct: product } = flashProduct[flashProduct?.length - 1];
            const formData = {
                cart: [id],
                name: addressValues?.name,
                phone: addressValues?.phone,
                address1: addressValues?.address_1,
                state: addressValues?.area,
                shippingPlaceId: product?.shippingRule?.shippingPlaces?.find(itm => itm?.state === addressValues?.area)?.id || null,
                country: "BD",
            };

            localStorage.setItem('userAddress', JSON.stringify(addressValues));
            setLoading(true);

            axios
                .post(`${API_URL}cart/update-shipping`, formData)
                .then(() => {
                    // Cash on delivery (2), the only method for now; the server prices the order.
                    axios.post(API_URL + "order/action", { orderMethod: 2, voucher: coupon?.code || null })
                        .then(res => {
                            if (res?.data?.success) {
                                message.success("Order confirmed successfully.");
                                fetchCartCount();
                                router.push(`/profile?tab=4&order_id=${res?.data?.data?.id}`)
                            }
                        })
                        .catch(err => {
                            message.error(err?.response?.data?.message || "Failed to confirm the order. Please try again.");
                        });


                })
                .catch((error) => {
                    message.error(error?.response?.data?.message || "Failed to confirm the order. Please try again.");
                })
                .finally(() => {
                    setLoading(false);
                });
        }).catch(err => {
            message.error('Please fill in all required address fields.');
        });
    };

    const fetchCartItems = async () => {
        setLoading(true);
        try {
            const response = await axios.get(`${API_URL}cart/by-user`);
            if (response?.data?.data?.length) {
                setFlashProduct(response?.data?.data);
            }

        } catch (error) {
            message.error('Failed to load cart items. Please try again.');
            // console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const savedAddress = localStorage.getItem('userAddress');
        const addressObj = JSON.parse(savedAddress);
        if (savedAddress) {
            handleValueChange({ area: addressObj?.area })
            addressForm.setFieldsValue(addressObj);
        }
        fetchCartItems();
    }, []);


    return (
        <section style={{ background: '#E5E4E2', position: 'relative' }}>
            <Spin spinning={loading}>
                <div className='container easy-checkout-container'>
                    <div>
                        <div className="easy-checkout-address-container">
                            <div className='address-header'>
                                <h5>Address Details</h5>
                            </div>
                            <div className="address-container">
                                <div>
                                    <Form
                                        form={addressForm}
                                        layout='vertical'
                                        // onFinish={onSubmitHandler}
                                        onValuesChange={handleValueChange}
                                    >
                                        <Row>
                                            <Col span={24} style={{ padding: '10px 0 10px 0' }}>
                                                <Form.Item name={'area'} initialValue={"M"}>
                                                    <Radio.Group>
                                                        <Space>
                                                            <Radio value={"M"}>Inside Dhaka City</Radio>
                                                            <Radio value={"C"}>Near Dhaka City</Radio>
                                                            <Radio value={"A"}>Outside Dhaka City</Radio>
                                                        </Space>
                                                    </Radio.Group>
                                                </Form.Item>
                                            </Col>
                                            <Col span={24}>
                                                <Form.Item
                                                    name={'name'}
                                                    label="Name"
                                                    rules={[
                                                        {
                                                            required: true,
                                                            message: "Name is required"
                                                        }
                                                    ]}
                                                    style={{ marginBottom: '8px' }}
                                                >
                                                    <Input
                                                        placeholder='Enter your name'
                                                        addonBefore={<UserOutlined />}
                                                    />
                                                </Form.Item>
                                            </Col>
                                            <Col span={24}>
                                                <Form.Item
                                                    name={'phone'}
                                                    label="Phone"
                                                    rules={[
                                                        {
                                                            required: true,
                                                            message: "Phone number is required",
                                                        },
                                                        {
                                                            pattern: /^01[3-9]\d{8}$/,
                                                            message: "Please enter a valid phone number",
                                                        },
                                                    ]}
                                                    style={{ marginBottom: '8px' }}
                                                >
                                                    <Input
                                                        type='number'
                                                        placeholder="Enter your phone"
                                                        prefix="+88"
                                                        addonBefore={<PhoneOutlined />}
                                                    />
                                                </Form.Item>
                                            </Col>
                                            <Col span={24}>
                                                <Form.Item
                                                    name={'address_1'}
                                                    label="Address"
                                                    rules={[
                                                        {
                                                            required: true,
                                                            message: "Address is required",
                                                        }
                                                    ]}
                                                    style={{ marginBottom: '8px' }}
                                                >
                                                    <Input.TextArea placeholder="Address" />
                                                </Form.Item>
                                            </Col>
                                        </Row>
                                    </Form>
                                </div>
                            </div>
                        </div>
                        <div className="easy-checkout-product-container">
                            <div className='cart-header'>
                                <h5>Order Summary</h5>
                            </div>
                            <div className='cart-items'>
                                {flashProduct[flashProduct?.length - 1]?.flashProduct?.id ? (
                                    <Row gutter={[0, 24]}>
                                        <Col span={24}>
                                            <Checkbox
                                                value={flashProduct[flashProduct?.length - 1]?.flashProduct?.id}
                                                checked={true}
                                                defaultChecked={true}
                                            >
                                                <div className='cart-item'>
                                                    <div>
                                                        <img alt="" src={MEDIA_BASE + flashProduct[flashProduct?.length - 1]?.flashProduct?.image} />
                                                    </div>
                                                    <Space direction='vertical' className='cart-product-info'>
                                                        <p>{flashProduct[flashProduct?.length - 1]?.flashProduct?.title}</p>
                                                        {line?.options ? <span className='cart-item-options'>{line.options}</span> : null}
                                                        <Space className='cart-item-price-container3'>
                                                            <span className='amount-span'>৳{flashProduct[flashProduct?.length - 1]?.flashProduct?.offered}</span>
                                                            {hasDiscount(flashProduct[flashProduct?.length - 1]?.flashProduct?.selling, flashProduct[flashProduct?.length - 1]?.flashProduct?.offered) && <span className='discount-span'>{calculateDiscount(flashProduct[flashProduct?.length - 1]?.flashProduct?.selling, flashProduct[flashProduct?.length - 1]?.flashProduct?.offered)}% Offer</span>}
                                                        </Space>
                                                    </Space>
                                                    <Space direction='vertical' size={0} className='cart-item-calculate'>
                                                        <span><b>৳{flashProduct[flashProduct?.length - 1]?.flashProduct?.offered}</b></span>
                                                        <span>x {flashProduct[flashProduct?.length - 1]?.quantity}</span>
                                                    </Space>
                                                </div>
                                            </Checkbox>
                                        </Col>
                                    </Row>
                                ) : (
                                    <div className='container'>
                                        <NoProduct text="No cart item found" />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                    <div>
                        <h5>Checkout</h5>
                        <div>
                            <span style={{ whiteSpace: 'nowrap' }}>Subtotal ({flashProduct[flashProduct?.length - 1]?.quantity} item)</span>
                            <span style={{ textAlign: 'right' }}>
                                <b>৳{roundMoney(subtotal)}</b>
                            </span>
                            <span>Shipping</span>
                            <span style={{ textAlign: 'right' }}>
                                <b>{coupon?.freeShipping ? 'Free' : `৳${delivery}`}</b>
                            </span>
                            {discount > 0 && (
                                <>
                                    <span>Coupon ({coupon.code})</span>
                                    <span style={{ textAlign: 'right' }}>
                                        <b>−৳{discount}</b>
                                    </span>
                                </>
                            )}
                            {line?.flashProduct?.id && (
                                <CouponBox
                                    cartIds={[line.id]}
                                    phone={addressForm.getFieldValue('phone')}
                                    coupon={coupon}
                                    onChange={setCoupon}
                                />
                            )}
                            <p className='summary-divider'></p>
                            <span>Total</span>
                            <span style={{ textAlign: 'right' }}>
                                <b>৳{roundMoney(subtotal + delivery - discount)}</b>
                            </span>
                            <Button
                                style={{
                                    background: flashProduct[flashProduct?.length - 1]?.flashProduct?.id ? 'black' : 'rgba(0, 0, 0, 0.3)',
                                    color: 'white',
                                    opacity: flashProduct[flashProduct?.length - 1]?.flashProduct?.id ? 1 : 0.9,
                                    gridColumn: 'span 2',
                                    padding: '18px',
                                    marginTop: '12px',
                                    cursor: flashProduct[flashProduct?.length - 1]?.flashProduct?.id ? 'pointer' : 'not-allowed',
                                }}
                                disabled={!flashProduct[flashProduct?.length - 1]?.flashProduct?.id}
                                onClick={handleOrderConfirmation}
                                icon={<CheckCircleFilled />}
                            >Confirm order</Button>
                        <Button
                            type="primary"
                            onClick={() => {
                                const whatsappLink = `https://wa.me/+8801829003004?text=Hi, I want to purchase a product`;
                                window.open(whatsappLink, '_blank');
                            }}
                            style={{ padding: '19px 0', background: 'black' }}
                            icon={<WhatsAppOutlined style={{ color: '#29A61A' }} />}
                        >
                            WhatsApp Us
                        </Button>
                        </div>
                        {
                            flashProduct[flashProduct?.length - 1]?.flashProduct?.id && (
                                <div className='cart-savings-notification'>
                                    <span>Your total saving amount on this order</span>
                                    <span>
                                        <b>৳{roundMoney((line.flashProduct.selling - line.flashProduct.offered) * line.quantity)}</b>
                                    </span>
                                </div>
                            )
                        }

                    </div>
                </div>
            </Spin>
            <a className='whatsapp-icon' href={`https://wa.me/+8801829003004?text=Hi, I want to purchase a product`}>
                <img alt="WhatsApp" src='/icon/whatsapp.svg' />
            </a>
        </section>
    );
};

export default EasyCheckout;
