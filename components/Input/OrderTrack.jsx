'use client';

import { API_URL } from '@/constant/apiEndpoint';
import { DELIVERY_DAYS, ORDER_STEPS, addDaysAndFormat } from '@/utils/helper';
import { Button, Col, Form, Input, message, Row, Space, Steps, Typography } from 'antd';
import axios from 'axios';
import React, { useState } from 'react';

const OrderTrack = () => {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [orderData, setOrderData] = useState(null);

    const finishHandler = async (val) => {
        // Encoded: codes are shown as "#2026...", and a bare # would end the URL.
        const api = `${API_URL}track-order?tracking_id=${encodeURIComponent(val?.code?.trim() || '')}`;
        const token = localStorage.getItem("token");

        try {
            setLoading(true);
            const response = await axios.get(api, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            message.success(response?.data?.message);
            if (response?.data?.status) {
                setOrderData(response?.data?.data)
            }
        } catch (error) {
            message.error(error.response?.data?.message || "An error occurred.");
        } finally {
            setLoading(false);
            form.resetFields();
        }
    };

    

    return (
        <div>
            <div className='track-order-form-container'>
                <div className='track-oder-form'>
                    <Form
                        form={form}
                        layout='vertical'
                        onFinish={finishHandler}
                    >
                        <Row gutter={[12, 0]}>
                            <Col span={24}>
                                <Typography.Title
                                    level={5}
                                >Enter the track code of your order
                                </Typography.Title>
                            </Col>
                            <Col span={24}>
                                <Form.Item
                                    name={'code'}
                                    required={true}
                                    label="Order"
                                    rules={[{
                                        required: true,
                                        message: "Tracking code is required"
                                    }]}
                                >
                                    <Input
                                        placeholder='Your Order. eg. 20230704N2H5X2'
                                    />
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Typography.Text
                                    style={{ marginBottom: '15px', display: 'block' }}
                                >Know the progress of your product delivery.
                                </Typography.Text>
                            </Col>
                        </Row>
                        <Row>
                            <Col span={24}>
                                <Button
                                    htmlType='submit'
                                    type='primary'
                                    style={{
                                        background: 'black',
                                        width: '100%',
                                        padding: '18px 0'
                                    }}
                                    loading={loading}
                                >Submit</Button>
                            </Col>
                        </Row>
                    </Form>
                </div>
                <div className='order-track-img'>
                    <img src="/images/track-order.png" alt="Track Order" />
                </div>
            </div>
            {
                orderData?.id ?
                    <div className='container order-details-container'>
                        <h4>Status of the Order</h4>
                        <div className='steps-container'>
                            <Steps
                                current={orderData?.status - 1}
                                status={orderData?.cancelled ? 'error' : undefined}
                                labelPlacement="vertical"
                                items={ORDER_STEPS.map((title) => ({ title }))}
                            />
                        </div>
                        <div>
                            <h3>
                                {orderData?.cancelled
                                    ? 'This order was cancelled.'
                                    : orderData?.status >= ORDER_STEPS.length
                                        ? `Delivered - ${addDaysAndFormat(orderData?.updated_at, 0)}`
                                        : `Estimated delivery - ${addDaysAndFormat(orderData?.updated_at, DELIVERY_DAYS)}`}
                            </h3>
                            <ul>
                                {
                                    orderData?.ordered_products?.map(itm => {
                                        return <li style={{ marginTop: '12px' }} key={itm?.id}>{itm?.product?.title}{itm?.options ? ` (${itm.options})` : ''}</li>
                                    })
                                }
                            </ul>
                        </div>
                    </div> : null
            }
        </div>
    );
};

export default OrderTrack;