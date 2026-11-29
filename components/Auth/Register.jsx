'use client';

import { API_URL, NAME, USE_MOCK } from '@/constant/apiEndpoint';
import { useAppContext } from '@/context/AppContext';
import { GoogleOutlined, LockOutlined, MailOutlined, NumberOutlined, UserOutlined } from '@ant-design/icons';
import { Button, Col, Form, Input, message, Row, Typography } from 'antd';
import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { handleSocialLogin } from './SocialLoginHandler';

const Register = () => {
    const [form] = Form.useForm();
    const [form2] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [isCodeOption, setIsCodeOption] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    // const [email, setEmail] = useState(null);
    const router = useRouter();
    const { isLoggedIn, commonData, fetchCartCount } = useAppContext();

    const finishHandler = async (values) => {
        setLoading(true);
        try {
            const response = await axios.post(
                `${API_URL}user/signup`,
                values,
                {
                    headers: {
                        'Content-Type': 'application/json',
                    },
                }
            );

            // With email verification off, the backend creates the account
            // straight away and returns a login token, like user/signin.
            if (response?.data?.status === 200 && response?.data?.data?.token) {
                message.success('Account created!');
                form.resetFields();
                localStorage.setItem('token', response.data.data.token);
                router.push('/');
                setTimeout(() => {
                    fetchCartCount();
                }, 0);
            } else if (response?.data?.status === 200) {
                setIsCodeOption(true);
                message.success('Registration successful!');
            }else{
                message.success(response?.data?.message)
            }
            // message.error(response?.data?.message)
            // form.resetFields();
        } catch (error) {
            message.error(
                error.response?.data?.message || 'Something went wrong. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    const finalFinishHandler = async () => {
        setLoading(true);
        try {
            const email = form.getFieldValue('email');
            const code = form2.getFieldValue('code');
            const values = { email, code };
            
            
    
            const response = await axios.post(
                `${API_URL}user/verify`,
                values,
                {
                    headers: {
                        'Content-Type': 'application/json',
                    },
                }
            );
    
            if (response?.data?.data?.email) {
                setIsCodeOption(false);
                setIsSuccess(true);
                message.success('Verification successful!');
            } else {
                message.error(response?.data?.message || 'Verification failed.');
            }
    
            form.resetFields();
            form2.resetFields();
        } catch (error) {
            message.error(
                error.response?.data?.message || 'Something went wrong. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };
    

    useEffect(() => {
        if(isLoggedIn){
            router.push('/')
        }

        return () => setIsCodeOption(false)
    }, [])

    return (
        <div className='auth-container'>
            <img src="/images/logo.png" alt="Logo" />

            {
                isCodeOption ?
                    <div>
                        <Typography.Title level={4} style={{ textAlign: 'center', marginBottom: '15px' }}>
                            Welcome to {NAME}
                        </Typography.Title>
                        <Typography.Text
                            style={{
                                fontSize: '16px',
                                textAlign: 'center',
                                display: 'block'
                            }}
                        >{USE_MOCK ? 'Demo mode: no email is sent. Enter any code below to verify your account.' : 'We have sent you and email containing a code. Please paste the code below in order to verify your account.'}</Typography.Text>
                        <Form
                            layout='vertical'
                            form={form2}
                            onFinish={finalFinishHandler}
                            style={{ marginTop: '15px' }}
                        >
                            <Row>
                                <Col span={24}>
                                    <Form.Item
                                        label={<b>Code</b>}
                                        name={'code'}
                                        style={{ marginBottom: '18px' }}
                                        rules={[
                                            {
                                                required: true,
                                                message: 'Enter code',
                                            }
                                        ]}
                                    >
                                        <Input
                                            placeholder='Enter code from your email'
                                            prefix={<NumberOutlined />}
                                        />
                                    </Form.Item>
                                </Col>

                                <Col
                                    span={24}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                    }}
                                >
                                    <Button
                                        htmlType='submit'
                                        type='primary'
                                        style={{ padding: '18px 35px', background: 'black', width: '100%' }}
                                        loading={loading}
                                    >
                                        Submit
                                    </Button>
                                </Col>
                            </Row>
                        </Form>
                        <Row
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                rowGap: '18px',
                                marginTop: '20px',
                            }}
                        >
                            <Col
                                span={24}
                                style={{
                                    fontSize: '16px',
                                    fontWeight: '600',
                                    textAlign: 'center',
                                }}
                            >
                                OR
                            </Col>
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
                                    }}
                                    disabled={loading}
                                    onClick={()=>handleSocialLogin('google')}
                                >
                                    Login with google
                                </Button>
                            </Col>
                            <Col
                                span={24}
                                style={{
                                    textAlign: 'center',
                                }}
                            >
                                <span>By continuing, you agree to the Privacy policy.</span>
                            </Col>
                        </Row>
                    </div> :

                    isSuccess ?
                        <div>
                            <Typography.Title level={4} style={{ textAlign: 'center', marginBottom: '15px' }}>
                                Welcome to {NAME}
                            </Typography.Title>
                            <Typography.Title level={4} style={{ textAlign: 'center', marginBottom: '15px' }}>
                            Success!!!
                            </Typography.Title>
                            <Typography.Text
                            style={{
                                fontSize: '15px',
                                display: 'block',
                                textAlign: 'center'
                            }}
                            >
                            <b>Congratulations.</b> You have successfully verified your account.
                            </Typography.Text>

                            <Typography.Text 
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                textAlign: 'center',
                                gap: '5px',
                                justifyContent: 'center',
                                marginTop: '10px'
                            }}
                            >
                            You can 
                            <b>
                            <Link href={'/login'}>Sign In</Link>    
                                </b> now.
                            </Typography.Text>
                            <Row
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    rowGap: '18px',
                                    marginTop: '20px',
                                }}
                            >
                                <Col
                                    span={24}
                                    style={{
                                        fontSize: '16px',
                                        fontWeight: '600',
                                        textAlign: 'center',
                                    }}
                                >
                                    OR
                                </Col>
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
                                        }}
                                        disabled={loading}
                                        onClick={()=>handleSocialLogin('google')}
                                    >
                                        Login with google
                                    </Button>
                                </Col>
                                <Col
                                    span={24}
                                    style={{
                                        textAlign: 'center',
                                    }}
                                >
                                    <span>By continuing, you agree to the Privacy policy.</span>
                                </Col>
                            </Row>
                        </div> :

                        <div>
                            <Typography.Title level={4} style={{ textAlign: 'center', marginBottom: '15px' }}>
                                Welcome to {NAME}
                            </Typography.Title>
                            <Form
                                layout='vertical'
                                form={form}
                                onFinish={finishHandler}
                            >
                                <Row>
                                    <Col span={24}>
                                        <Form.Item
                                            label={<b>Name</b>}
                                            name={'name'}
                                            style={{ marginBottom: '18px' }}
                                            rules={[{ required: true, message: 'Name is required' }]}
                                        >
                                            <Input
                                                placeholder='Your Name'
                                                prefix={<UserOutlined />}
                                            />
                                        </Form.Item>
                                    </Col>
                                    <Col span={24}>
                                        <Form.Item
                                            label={<b>Email</b>}
                                            name={'email'}
                                            style={{ marginBottom: '18px' }}
                                            rules={[
                                                {
                                                    type: 'email',
                                                    message: 'Enter a valid email',
                                                },
                                                { required: true, message: 'Email is required' },
                                            ]}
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
                                            style={{ marginBottom: '18px' }}
                                            rules={[
                                                { required: true, message: 'Password is required' },
                                                { min: 8, message: 'Password must be at least 8 characters' },
                                            ]}
                                            hasFeedback
                                        >
                                            <Input.Password
                                                placeholder='Your password'
                                                prefix={<LockOutlined />}
                                            />
                                        </Form.Item>
                                    </Col>
                                    <Col span={24}>
                                        <Form.Item
                                            label={<b>Confirm password</b>}
                                            name={'confirm_password'}
                                            style={{ marginBottom: '18px' }}
                                            dependencies={['password']}
                                            rules={[
                                                { required: true, message: 'Please confirm your password' },
                                                ({ getFieldValue }) => ({
                                                    validator(_, value) {
                                                        if (!value || getFieldValue('password') === value) {
                                                            return Promise.resolve();
                                                        }
                                                        return Promise.reject(
                                                            new Error('Passwords do not match')
                                                        );
                                                    },
                                                }),
                                            ]}
                                            hasFeedback
                                        >
                                            <Input.Password
                                                placeholder='Confirm your password'
                                                prefix={<LockOutlined />}
                                            />
                                        </Form.Item>
                                    </Col>
                                    <Col
                                        span={24}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                        }}
                                    >
                                        <Link href={'/forgot-password'} style={{ color: '#555' }}>
                                            Forgot password
                                        </Link>
                                        <Button
                                            htmlType='submit'
                                            type='primary'
                                            style={{ padding: '18px 35px', background: 'black' }}
                                            loading={loading}
                                        >
                                            Submit
                                        </Button>
                                    </Col>
                                </Row>
                            </Form>
                            <Row
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    rowGap: '18px',
                                    marginTop: '20px',
                                }}
                            >
                                <Col
                                    span={24}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        columnGap: '7px',
                                    }}
                                >
                                    <span>Do not have an account? </span>
                                    <Link
                                        href={'/login'}
                                        style={{
                                            color: 'black',
                                            fontWeight: '600',
                                        }}
                                    >
                                        Sign in
                                    </Link>
                                </Col>
                                <Col
                                    span={24}
                                    style={{
                                        fontSize: '16px',
                                        fontWeight: '600',
                                        textAlign: 'center',
                                    }}
                                >
                                    OR
                                </Col>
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
                                        }}
                                        disabled={loading}
                                        onClick={()=>handleSocialLogin('google')}
                                    >
                                        Login with google
                                    </Button>
                                </Col>
                                <Col
                                    span={24}
                                    style={{
                                        textAlign: 'center',
                                    }}
                                >
                                    <span>By continuing, you agree to the Privacy policy.</span>
                                </Col>
                            </Row>
                        </div>
            }
            <p>© 2026 - {commonData?.site_setting?.copyright_text} All rights reserved.</p>
        </div>
    );
};

export default Register;
