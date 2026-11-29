'use client';

import { API_URL } from '@/constant/apiEndpoint';
import { PhoneOutlined } from '@ant-design/icons';
import { Button, Col, Form, Input, message, Row, Space, Typography } from 'antd';
import axios from 'axios';
import React, { useState } from 'react';

const Contact = () => {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);

    const submitHandler = async (values) => {
        setLoading(true);
        try {
            const response = await axios.post(`${API_URL}contact`, values);
            message.success(response?.data?.message || 'Message sent.');
            form.resetFields();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className='contact-form-container'>
            <div className='contact-form'>
                <Form
                    form={form}
                    layout='vertical'
                    onFinish={submitHandler}
                >
                    <Row gutter={[12, 0]}>
                        <Col span={24} lg={12}>
                            <Form.Item
                                name={'name'}
                                required={true}
                                rules={[{ required: true, message: 'Name is required' }]}
                                label="Name"
                            >
                                <Input
                                    placeholder='Your Name'
                                />
                            </Form.Item>
                        </Col>
                        <Col span={24} lg={12}>
                            <Form.Item
                                name={'email'}
                                required={true}
                                rules={[
                                    {
                                        type: 'email',
                                        message: 'Please enter valid email'
                                    },
                                    { required: true, message: 'Email is required' }
                                ]}
                                label="Email"
                            >
                                <Input
                                    placeholder='Your Email'
                                />
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item
                                name={'subject'}
                                required={true}
                                rules={[{ required: true, message: 'Subject is required' }]}
                                label="Subject"
                            >
                                <Input
                                    placeholder='Subject'
                                />
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item
                                name={'message'}
                                required={true}
                                rules={[{ required: true, message: 'Message is required' }]}
                                label="Message"
                            >
                                <Input.TextArea
                                    placeholder='Message'
                                    rows={6}
                                />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row>
                        <Col span={24}>
                            <Button
                                htmlType='submit'
                                type='primary'
                                loading={loading}
                                style={{
                                    background: 'black',
                                    width: '100%',
                                    padding: '18px 0'
                                }}
                            >Submit</Button>
                        </Col>
                    </Row>
                </Form>
            </div>
            <div className='contact-address'>
                <Space
                    direction='vertical'
                    size={25}
                >
                    <Space align='start'>
                        <PhoneOutlined className='contact-icon-circle' />
                        <Space direction='vertical'>
                            <Typography.Title level={5} style={{ margin: '0' }}>Phone</Typography.Title>
                            <Typography.Text>+880 1313-588800</Typography.Text>
                        </Space>
                    </Space>
                    <Space align='start'>
                        <PhoneOutlined className='contact-icon-circle' />
                        <Space direction='vertical'>
                            <Typography.Title level={5} style={{ margin: '0' }}>Address</Typography.Title>
                            <Typography.Text>66/3, Senpara Parbata, Mirpur-10, Dhaka-1216</Typography.Text>
                        </Space>
                    </Space>
                </Space>
            </div>
        </div>
    );
};

export default Contact;