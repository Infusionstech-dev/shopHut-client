'use client';

import { API_URL, NAME, USE_MOCK } from '@/constant/apiEndpoint';
import { DEMO_CREDENTIALS } from '@/mock/api';
import { useAppContext } from '@/context/AppContext';
import { getLocalToken } from '@/utils/helper';
import { GoogleOutlined, LockOutlined, MailOutlined } from '@ant-design/icons';
import { Alert, Button, Col, Form, Input, message, Row, Typography } from 'antd';
import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { handleSocialLogin } from './SocialLoginHandler';

const Login = () => {

    const [form] = Form.useForm();
    const { isLoggedIn, commonData } = useAppContext();
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const { fetchCartCount } = useAppContext();

    const onLoginHandler = async (values) => {
        setLoading(true);
        try {
            const response = await axios.post(
                `${API_URL}user/signin`,
                {
                    ...values,
                    user_token: getLocalToken()
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                    },
                }
            );
            
            if(response?.data?.status === 200){
                message.success('Login successful!');
                form.resetFields();
                localStorage.setItem('token',response?.data?.data?.token)
                router.push('/');

                setTimeout(() => {
                    fetchCartCount();
                }, 0);
                
            } else {
                message.warning(response?.data?.message)
            }

        } catch (error) {
            message.error(
                error.response?.data?.message || 'Something went wrong. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };
    
    useEffect(()=> {
        if(isLoggedIn){
            router.push('/')
        }
    },[router])

    // The backend sends the browser back here when Google login fails.
    useEffect(() => {
        const socialError = new URLSearchParams(window.location.search).get('social_error');
        if (socialError) {
            message.error(socialError === 'unavailable' ? 'Google login is not set up yet. Please use email and password.' : 'Google login failed. Please try again.');
        }
    }, []);

    return (
        <div className='auth-container'>
            <img src="/images/logo.png" alt="Logo" />

            <div>
                <Typography.Title level={4} style={{ textAlign: 'center', marginBottom: '15px' }}>
                    Welcome to {NAME}
                </Typography.Title>
                {
                    USE_MOCK ?
                        <Alert
                            type='info'
                            showIcon
                            style={{ marginBottom: '15px' }}
                            message={<span>Demo account: <b>{DEMO_CREDENTIALS.email}</b> / <b>{DEMO_CREDENTIALS.password}</b></span>}
                            action={<Button size='small' onClick={() => form.setFieldsValue(DEMO_CREDENTIALS)}>Fill</Button>}
                        /> : ''
                }
                <Form layout='vertical' form={form} onFinish={onLoginHandler}>
                    <Row>
                        <Col span={24}>
                            <Form.Item
                                label={<b>Email</b>}
                                rules={[
                                    {
                                        type: 'email',
                                        message: 'Enter valid email'
                                    },
                                    {
                                        required: true,
                                        message: 'Email is required'
                                    }
                                ]}
                                name={'email'}
                                style={{
                                    marginBottom: '18px'
                                }}
                            >
                                <Input
                                    placeholder='Your email'
                                    prefix={<MailOutlined />}
                                />
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item
                                label={<b>Password</b>}
                                name={'password'}
                                style={{
                                    marginBottom: '18px'
                                }}
                                rules={[
                                    {
                                        required: true,
                                        message: 'Password is required'
                                    }
                                ]}
                            >
                                <Input.Password
                                    placeholder='Your password'
                                    prefix={<LockOutlined />}
                                />
                            </Form.Item>
                        </Col>
                        <Col
                            span={24}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between'
                            }}
                        >
                            <Link
                                href={'/forgot-password'}
                                style={{
                                    color: '#555'
                                }}
                            >Forgot password</Link>
                            <Button
                                htmlType='submit'
                                type='primary'
                                style={{ padding: '18px 35px', background: 'black' }}
                                loading={loading}
                            >Submit</Button>
                        </Col>
                    </Row>
                </Form>
                <Row
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        rowGap: '18px',
                        marginTop: '20px'
                    }}
                >
                    <Col
                        span={24}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            columnGap: '7px'
                        }}
                    >
                        <span>Do not have an account? </span>
                        <Link
                            href={'/register'}
                            style={{
                                color: 'black',
                                fontWeight: '600'
                            }}
                        >Create an account</Link>
                    </Col>
                    <Col
                        span={24}
                        style={{
                            fontSize: '16px',
                            fontWeight: '600',
                            textAlign: 'center'
                        }}
                    >OR</Col>
                    <Col span={24}>
                        <Button
                            icon={<GoogleOutlined />}
                            style={{
                                width: '100%',
                                background: '#E8F0FE',
                                borderColor: '#ccc',
                                color: '#111',
                                textAlign: 'center',
                                transition: 'all 0.1s',
                                padding: '20px 0',
                                cursor: 'pointer'
                            }}
                            onClick={()=>handleSocialLogin('google')}
                        >
                            Login with Google
                        </Button>
                    </Col>

                    <Col
                        span={24}
                        style={{
                            textAlign: 'center'
                        }}
                    >
                        <span>By continuing, you agree to the Privacy policy .</span>
                    </Col>
                </Row>

            </div>
            <p>© 2026 - {commonData?.site_setting?.copyright_text} All rights reserved.</p>
        </div>
    );
};

export default Login;