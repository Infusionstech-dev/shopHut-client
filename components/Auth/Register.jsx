'use client';

import { API_URL, NAME } from '@/constant/apiEndpoint';
import { useAppContext } from '@/context/AppContext';
import { GoogleOutlined, LockOutlined, MailOutlined, NumberOutlined, UserOutlined } from '@ant-design/icons';
import { Button, Col, Form, Input, message, Row, Typography } from 'antd';
import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { handleSocialLogin } from './SocialLoginHandler';
import { apiFormErrors } from '@/utils/helper';

const Register = () => {
    const [form] = Form.useForm();
    const [form2] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [isCodeOption, setIsCodeOption] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    // const [email, setEmail] = useState(null);
    const router = useRouter();
    const { isLoggedIn, authReady, signIn, commonData } = useAppContext();

    const finishHandler = async (values) => {
        setLoading(true);
        try {
            const response = await axios.post(`${API_URL}auth/signup`, {
                name: values?.name,
                email: values?.email,
                password: values?.password,
                confirmPassword: values?.confirm_password,
            });

            // With email verification off, the backend creates the account straight away and
            // answers { accessToken, user } with the refresh cookie, like auth/signin. Otherwise it
            // emails a code (data: null) and the account is created by auth/verify.
            if (response?.data?.success && response?.data?.data?.accessToken) {
                message.success('Account created!');
                form.resetFields();
                signIn(response.data.data);
                router.push('/');
            } else if (response?.data?.success) {
                setIsCodeOption(true);
                message.success(response?.data?.message || 'Registration successful!');
            }else{
                message.success(response?.data?.message)
            }
            // message.error(response?.data?.message)
            // form.resetFields();
        } catch (error) {
            // "Validation failed" alone does not say what to fix: show each reason under its field
            // (e.g. "The password is too similar to the name.") and the first one in the toast.
            const { fields, message: reason } = apiFormErrors(error, ['name', 'email', 'password', 'confirm_password'], { confirmPassword: 'confirm_password' });
            form.setFields(fields);
            message.error(reason);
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
            
            
    
            // Checks the code, creates the account and signs it in: { accessToken, user } and the
            // refresh cookie.
            const response = await axios.post(`${API_URL}auth/verify`, values);

            if (response?.data?.success && response?.data?.data?.accessToken) {
                setIsCodeOption(false);
                message.success('Verification successful! You are now signed in.');
                signIn(response.data.data);
                router.push('/');
            } else {
                message.error(response?.data?.message || 'Verification failed.');
            }
    
            form.resetFields();
            form2.resetFields();
        } catch (error) {
            const { fields, message: reason } = apiFormErrors(error, ['code']);
            form2.setFields(fields);
            message.error(reason);
        } finally {
            setLoading(false);
        }
    };
    

    // Already signed in (known once the first refresh has answered): nothing to do here.
    useEffect(() => {
        if(authReady && isLoggedIn){
            router.push('/')
        }
    }, [authReady, isLoggedIn, router])

    useEffect(() => () => setIsCodeOption(false), [])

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
                        >We have sent you an email containing a code. Please paste the code below in order to verify your account.</Typography.Text>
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
                                    <span>Already have an account? </span>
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
            <p>© 2026 - {commonData?.siteSetting?.copyrightText} All rights reserved.</p>
        </div>
    );
};

export default Register;
