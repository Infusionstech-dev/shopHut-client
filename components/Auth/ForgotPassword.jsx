'use client';

import { API_URL, NAME } from '@/constant/apiEndpoint';
import { useAppContext } from '@/context/AppContext';
import { GoogleOutlined, MailOutlined } from '@ant-design/icons';
import { Button, Col, Form, Input, message, Row, Typography } from 'antd';
import axios from 'axios';
import Link from 'next/link';
import React, { useState } from 'react';
import PasswordResetForm from './PasswordResetForm';
import { handleSocialLogin } from './SocialLoginHandler';

const ForgotPassword = () => {
    const [form] = Form.useForm();
    const [passForm] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [isResetPage, setIsResetPage] = useState(false);
    const [isVerifiedPage, setIsVerifiedPage] = useState(false);
    const { commonData } = useAppContext();

    const finishHandler = async (values) => {
        setLoading(true);
        try {
            // The answer is the same whether or not the email has an account (so this page cannot
            // be used to find out who is registered): move on to the code step either way.
            const response = await axios.post(`${API_URL}auth/forgot-password`, { email: values?.email });
            if (response?.data?.success) {
                message.success(response?.data?.message);
                setIsResetPage(true);
                setTimeout(() => {
                    passForm.setFieldValue('email', values?.email)
                }, 100);
            }
            form.resetFields();
        } catch (error) {
            message.error(
                error.response?.data?.message || 'Something went wrong. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };


    const finalFinishHandler = async (val) => {

        const values = {
            email: val?.email,
            code: val?.code,
            password: val?.confirm_password
        }

        setLoading(true);
        try {
            // Sets the new password with the emailed code and signs the account out everywhere; the
            // customer then signs in with the new password.
            const response = await axios.post(`${API_URL}auth/reset-password`, values);
            if (response?.data?.success) {
                setIsResetPage(false);
                setIsVerifiedPage(true);
            }
            form.resetFields();
        } catch (error) {
            message.error(
                error.response?.data?.message || 'Something went wrong. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    }
    return (
        <div className='auth-container'>
            <img src="/images/logo.png" alt="Logo" />

            <div>
                <Typography.Title level={4} style={{ textAlign: 'center', marginBottom: '15px' }}>
                    Welcome to {NAME}
                </Typography.Title>
                {
                    isResetPage ?
                        <PasswordResetForm
                            finalFinishHandler={finalFinishHandler}
                            loading={loading}
                            passForm={passForm}
                        />
                        :
                        isVerifiedPage ?
                            <div>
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
                            </div> :
                            <Form layout='vertical' form={form} onFinish={finishHandler}>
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
                                                    message: "Email is required"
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
                                    <Col
                                        span={24}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between'
                                        }}
                                    >
                                        <Button
                                            htmlType='submit'
                                            type='primary'
                                            style={{
                                                width: '100%',
                                                padding: '18px 35px',
                                                background: 'black'
                                            }}
                                            loading={loading}
                                        >Submit</Button>
                                    </Col>
                                </Row>
                            </Form>
                }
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
                            Login with google</Button>
                    </Col>
                    <Col
                        span={24}
                        style={{
                            textAlign: 'center'
                        }}
                    >
                        <span>By continuing, you agree to the Privacy policy.</span>
                    </Col>
                </Row>

            </div>
            <p>© 2026 - {commonData?.siteSetting?.copyrightText} All rights reserved.</p>
        </div>
    );
};

export default ForgotPassword;