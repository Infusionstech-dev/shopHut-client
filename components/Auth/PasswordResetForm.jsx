import React from 'react';
import { Form, Input, Button, Row, Col } from 'antd';
import { MailOutlined, LockOutlined, KeyOutlined } from '@ant-design/icons';

const PasswordResetForm = ({ passForm, finalFinishHandler, Loading }) => {
    return (
        <Form layout="vertical" form={passForm} onFinish={finalFinishHandler}>
            <Row>
                <Col span={24}>
                    <Form.Item
                        label={<b>Email</b>}
                        name="email"
                        rules={[
                            { type: 'email', message: 'Enter valid email' },
                            { required: true, message: 'Email is required' },
                        ]}
                        style={{ marginBottom: '18px' }}
                    >
                        <Input
                            placeholder="Your email"
                            prefix={<MailOutlined />}
                            disabled={true}
                        />
                    </Form.Item>
                </Col>
                <Col span={24}>
                    <Form.Item
                        label={<b>Code</b>}
                        name="code"
                        rules={[
                            { required: true, message: 'Code is required' },
                        ]}
                        style={{ marginBottom: '18px' }}
                    >
                        <Input
                            placeholder="Enter code here"
                            prefix={<KeyOutlined />}
                        />
                    </Form.Item>
                </Col>
                <Col span={24}>
                    <Form.Item
                        label={<b>New Password</b>}
                        name="new_password"
                        rules={[
                            { required: true, message: 'New password is required' },
                        ]}
                        style={{ marginBottom: '18px' }}
                    >
                        <Input.Password
                            placeholder="Enter new password"
                            prefix={<LockOutlined />}
                        />
                    </Form.Item>
                </Col>
                <Col span={24}>
                    <Form.Item
                        label={<b>Confirm Password</b>}
                        name="confirm_password"
                        dependencies={['new_password']}
                        rules={[
                            { required: true, message: 'Confirm password is required' },
                            ({ getFieldValue }) => ({
                                validator(_, value) {
                                    if (!value || getFieldValue('new_password') === value) {
                                        return Promise.resolve();
                                    }
                                    return Promise.reject(new Error('Passwords do not match!'));
                                },
                            }),
                        ]}
                        style={{ marginBottom: '18px' }}
                    >
                        <Input.Password
                            placeholder="Enter confirm password"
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
                    <Button
                        htmlType="submit"
                        type="primary"
                        style={{
                            width: '100%',
                            padding: '18px 35px',
                            background: 'black',
                        }}
                        loading={Loading}
                    >
                        Submit
                    </Button>
                </Col>
            </Row>
        </Form>
    );
};

export default PasswordResetForm;
