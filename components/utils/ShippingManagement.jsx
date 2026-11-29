'use client';

import { Button, Checkbox, Col, Form, Input, message, Modal, Radio, Row, Select, Space, Spin } from 'antd';
import React, { useEffect, useState } from 'react';
import NoProduct from '../common/NoProduct';
import { calculateDiscount, getLocalToken, roundMoney } from '@/utils/helper';
import { API_URL, MEDIA_BASE } from '@/constant/apiEndpoint';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { CheckCircleFilled, PhoneOutlined, UserOutlined, WhatsAppOutlined } from '@ant-design/icons';
import { useAppContext } from '@/context/AppContext';
import CouponBox from './CouponBox';

const DEFAULT_SHIPPING_CHARGE = { M: 70, C: 90, A: 130 };

const ShippingManagement = () => {
    const [form] = Form.useForm();
    const [addressForm] = Form.useForm();
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [flashProduct, setFlashProduct] = useState([]);
    const [area, setArea] = useState("M");
    // No online payment gateway is connected yet, so cash on delivery is the only method.
    const [paymentMethod, setPaymentMethod] = useState([
        {
            id: 1,
            label: "Cash on delivery",
            icon: '/icon/cash-on-delivery.png',
            selected: true
        }
    ]);

    const { fetchCartCount } = useAppContext();
    const [coupon, setCoupon] = useState(null);

    // Delivery charge for the chosen area, as configured in the backend.
    const shippingPlaces = flashProduct?.find(itm => itm?.selected === 1)?.flash_product?.shipping_rule?.shipping_places;
    const shippingCharge = +(shippingPlaces?.find(itm => itm?.state === area)?.price ?? DEFAULT_SHIPPING_CHARGE[area]);

    // Totals. A coupon takes money off the products, and may waive the delivery charge.
    const selectedLines = flashProduct.filter(item => item?.selected === 1);
    const subtotal = selectedLines.reduce((total, item) => total + (item?.quantity * item?.flash_product?.offered), 0);
    const delivery = coupon?.free_shipping ? 0 : shippingCharge;
    const discount = coupon ? +coupon.discount : 0;

    const fetchCartItems = async () => {
        setLoading(true);
        try {
            const token = getLocalToken();
            const response = await axios.get(`${API_URL}cart/by-user?user_token=${token}`);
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
    }, [router]);


    useEffect(() => {
        if (flashProduct?.length) {
            const cartListID = flashProduct
                .map(itm => itm?.selected === 1 ? itm?.id : undefined)
                .filter(id => id !== undefined);

            form.setFieldValue('cartList', cartListID);
        }
    }, [flashProduct]);

    const proceedToCheckOut = (productList) => {
        addressForm.validateFields().then((addressValues) => {
            const { flash_product } = flashProduct?.find(itm => itm?.selected === 1);
            const formData = {
                name: addressValues?.name,
                phone: addressValues?.phone,
                state: addressValues?.area,
                shipping_place_id: flash_product?.shipping_rule?.shipping_places?.find(itm => itm?.state === addressValues?.area)?.id,
                selected_address: -1,
                country: "BD",
                address_1: addressValues?.address_1,
                user_token: getLocalToken(),
                cart: productList?.reduce((acc, item) => {
                    if (item?.selected === 1) {
                        acc[item.id] = {
                            "cart": item.id,
                            shipping_type: item?.shipping_type,
                            single_shipping: true,
                            shipping_place: flash_product?.shipping_rule?.shipping_places?.find(itm => itm?.state === addressValues?.area),
                        };
                    }
                    return acc;
                }, {})
            };

            localStorage.setItem('userAddress', JSON.stringify(addressValues));
            setLoading(true);

            axios
                .post(`${API_URL}cart/update-shipping`, formData)
                .then((response) => {
                    const data = {
                        user_token: getLocalToken(),
                        order_method: 2,
                        voucher: coupon?.code || null,
                        time_zone: "Asia/Dhaka"
                    };

                    axios.post(API_URL + "order/action", {
                        data: JSON.stringify(data),
                    })
                        .then(res => {
                            if (res?.data?.data?.id) {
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

    // async (shippingAmount, productList) => {
    //     const data = {
    //         selected_address: address?.find(itm => itm?.selected)?.id,
    //         user_token: getLocalToken(),
    // cart: productList?.reduce((acc, item) => {
    //     if(item?.selected === 1){
    //         acc[item.id] = { 
    //             "cart": item.id, 
    //             shipping_type: item?.shipping_type,
    //             single_shipping: true,
    //             shipping_place: item?.flash_product?.shipping_rule?.shipping_places?.find(itm => itm?.state === address?.find(adrs => adrs?.selected)?.state),
    //          };
    //     }
    //     return acc;
    // }, {})
    //     }

    //     if(!data?.selected_address){
    //         message.error("Address is required");
    //         return
    //     }

    //     setLoading(true);

    //     try {
    //         const response = await axios.post(API_URL + "cart/update-shipping", data, {
    //             headers: {
    //                 'Content-Type': 'application/json',
    //             }
    //         });

    //         if(response?.data?.status === 200){
    //             router.push('/checkout')
    //         }

    //     } catch (err) {
    //         message.error(err.message)
    //     } finally {
    //         setLoading(false);
    //     }

    // }
    const handleValueChange = (e) => {
        if (e?.area) {
            setArea(e.area); // M: inside Dhaka, C: near Dhaka, A: outside Dhaka
        }
    };

    const paymentMethodChangeHandler = (id) => {
        setPaymentMethod((prevMethods) =>
            prevMethods.map((method) => ({
                ...method,
                selected: method.id === id,
            }))
        );
    };


    return (
        <>
            <section style={{ background: '#E5E4E2', position: 'relative' }}>
                <Spin spinning={loading}>
                    <div className='container shipping-container'>
                        <div>
                            <div className='shipping-address-payment-container'>
                                <div>
                                    <div className='cart-header'>
                                        <h5>Delivery Address</h5>
                                    </div>
                                    <div className='shipping-address-container'>
                                        <Form
                                            form={addressForm}
                                            layout='vertical'
                                            // onFinish={onSubmitHandler}
                                            onValuesChange={handleValueChange}
                                        >
                                            <Row>
                                                <Col span={24} style={{ padding: '10px 0 10px 0' }}>
                                                    <Form.Item
                                                        name={'area'}
                                                        initialValue={"M"}
                                                        style={{
                                                            marginBottom: '5px'
                                                        }}
                                                    >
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
                                <div>
                                    <div className='cart-header'>
                                        <h5>Select payment method</h5>
                                    </div>
                                    <div className='shipping-payment-container'>
                                        <div className='shipping-inner-payment-container'>
                                            {
                                                paymentMethod?.map(itm => (
                                                    <div
                                                        className={`cash-on-delivery-card ${itm?.selected ? 'active-payment' : ''}`}
                                                        key={itm?.id}
                                                        onClick={() => paymentMethodChangeHandler(itm?.id)}
                                                    >
                                                        <img src={itm?.icon} />
                                                        <span>{itm?.label}</span>
                                                    </div>
                                                ))
                                            }
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div>
                                <div className='cart-header'>
                                    <h5>Order Summary</h5>
                                </div>
                                <div className='cart-items2'>
                                    {flashProduct?.filter(item => item.selected === 1)?.length ? (
                                        <Form form={form}>
                                            <Form.Item name={'cartList'}>
                                                <Checkbox.Group
                                                    className='check'
                                                    style={{ width: '100%' }}
                                                    onChange={async (checkedValues) => {
                                                        return
                                                        const allValues = flashProduct.map((item) => item.id);
                                                        const unselectedValues = allValues.filter(id => !checkedValues.includes(id));

                                                        const data = {
                                                            checked: checkedValues,
                                                            isBundle: false,
                                                            unchecked: unselectedValues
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

                                                        {flashProduct?.filter(itm => itm?.selected === 1)?.map(itm => {
                                                            return (
                                                                <Col span={24} key={itm?.id}>
                                                                    {/* <Checkbox
                                                                        value={itm?.id}
                                                                        checked={itm?.selected === 1}
                                                                    > */}
                                                                        <div className='cart-item'>
                                                                            <div>
                                                                                <img src={MEDIA_BASE + itm?.flash_product?.image} />
                                                                            </div>
                                                                            <Space direction='vertical' className='cart-product-info'>
                                                                                <p>{itm?.flash_product?.title}</p>
                                                                                {itm?.options ? <span className='cart-item-options'>{itm.options}</span> : null}
                                                                                <Space className='cart-item-price-container2'>
                                                                                    <span className='amount-span'>৳{itm?.flash_product?.offered}</span>
                                                                                    <span className='discount-span'>{calculateDiscount(itm?.flash_product?.selling, itm?.flash_product?.offered)}% Offer</span>
                                                                                </Space>
                                                                                <Space className='cart-item-action-container'>
                                                                                    <Radio.Group defaultValue={1}>
                                                                                        <Radio value={1}>From location
                                                                                            (৳{shippingCharge})
                                                                                        </Radio>
                                                                                    </Radio.Group>
                                                                                </Space>
                                                                            </Space>
                                                                            <Space direction='vertical' size={0} className='cart-item-calculate'>
                                                                                <span><b>৳{itm?.flash_product?.offered}</b></span>
                                                                                <span>x {itm?.quantity}</span>
                                                                            </Space>
                                                                        </div>
                                                                    {/* </Checkbox> */}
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
                            </div>
                        </div>
                        <div>
                            <h5>Checkout</h5>
                            <div>
                                <span>Subtotal ({selectedLines.length} items)</span>
                                <span style={{ textAlign: 'right' }}>
                                    <b>৳{Number(subtotal).toFixed(2)}</b>
                                </span>
                                <span>Shipping</span>
                                <span style={{ textAlign: 'right' }}>
                                    <b>{coupon?.free_shipping ? 'Free' : `৳${shippingCharge}`}</b>
                                </span>
                                {discount > 0 && (
                                    <>
                                        <span>Coupon ({coupon.code})</span>
                                        <span style={{ textAlign: 'right' }}>
                                            <b>−৳{Number(discount).toFixed(2)}</b>
                                        </span>
                                    </>
                                )}
                                {selectedLines.length > 0 && (
                                    <CouponBox
                                        cartIds={selectedLines.map(item => item.id)}
                                        phone={addressForm.getFieldValue('phone')}
                                        coupon={coupon}
                                        onChange={setCoupon}
                                    />
                                )}
                                <p className='summary-divider'></p>
                                <span>Total</span>
                                <span style={{ textAlign: 'right' }}>
                                    <b>৳{Number(subtotal + delivery - discount).toFixed(2)}</b>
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
                                    onClick={() => proceedToCheckOut(flashProduct)}
                                    icon={<CheckCircleFilled />}
                                >
                                    Confirm Order
                                </Button>
                                <Button
                            type="primary"
                            onClick={() => {
                                const whatsappLink = `https://wa.me/+8801829003004?text=Hi, I want to purchase a product`;
                                window.open(whatsappLink, '_blank');
                            }}
                            style={{ padding: '17px 0', background: 'black', gridColumn: 'span 2', marginTop: '10px' }}
                            icon={<WhatsAppOutlined style={{ color: '#29A61A' }} />}
                        >
                            WhatsApp Us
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
                <a className='whatsapp-icon' href={`https://wa.me/+8801829003004?text=Hi, I want to purchase a product`}>
                    <img src='/icon/whatsapp.svg' />
                </a>
            </section>
        </>
    );
};

export default ShippingManagement;
