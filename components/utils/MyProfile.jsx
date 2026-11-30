'use client';

import { useAppContext } from '@/context/AppContext';
import { KeyOutlined, LockOutlined, MailOutlined, UserOutlined } from '@ant-design/icons';
import { Button, Card, Col, Form, Input, message, Popconfirm, Row, Tabs } from 'antd';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '@/constant/apiEndpoint';

const MyProfile = () => {
    const [form] = Form.useForm();
    const [passForm] = Form.useForm();
    const router = useRouter();
    const { isLoggedIn, authReady, userData, setUserData, signIn, signOutUser } = useAppContext();
    const [loading, setLoading] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);

    // Only for a signed-in customer; known once the first refresh has answered.
    useEffect(() => {
        if (authReady && !isLoggedIn) {
            router.push('/login');
        }
    }, [authReady, isLoggedIn, router]);

    useEffect(()=>{
        form.setFieldsValue({...userData})
    },[router, userData])

    // The access token goes with every request (context/AppContext.js); an expired one is renewed
    // there, once, before the request is repeated.
    const finishHandler = async (val) => {
      try {
        setLoading(true);
        const response = await axios.post(`${API_URL}user/update-profile`, { name: val?.name });
        if(response?.data?.success){
            message.success(response?.data?.message);
            setUserData((prev) => ({ ...prev, name: response?.data?.data?.name }));
        }
      } catch (error) {
        message.error(error?.response?.data?.message || 'Could not update your profile. Please try again.');
      } finally {
        setLoading(false);
      }
    };

  const logoutHandler = async () => {
    setLoading(true);
    try {
      await signOutUser();
      message.success('Logout successful!');
      router.push('/');
    } finally {
      setLoading(false);
    }
  };

  // Deletes the account and every session of it on the server; this browser is then a guest.
  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      const response = await axios.post(`${API_URL}user/delete`);
      if (response?.data?.success) {
        message.success(response.data.message || 'Account deleted successfully.');
        await signOutUser();
        router.push('/');
      } else {
        message.error(response?.data?.message || 'Deletion failed. Please try again.');
      }
    } catch (error) {
      message.error(
        error.response?.data?.message || 'Something went wrong. Please try again.'
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  // The other devices are signed out; this browser stays signed in with the new session the
  // answer carries ({ accessToken, user } and a new refresh cookie).
  const passwordChangeHandler = async (val) => {
    try {
      setLoading(true);
      const response = await axios.post(`${API_URL}user/update-user-password`, { currentPassword: val?.currentPassword, newPassword: val?.newPassword });
      if(response?.data?.success){
          message.success(response?.data?.message);
          passForm.resetFields();
          signIn(response.data.data);
      }
    } catch (error) {
      message.error(error?.response?.data?.message || 'Could not update your password. Please try again.');
    } finally {
      setLoading(false);
    }
  };
    

    return (
        <Card
        title={'My Profile'}
        styles={{
          body: {
            padding: '0px 12px'
          }
        }}
        extra={    <Popconfirm
            title="Delete Account"
            description="Do you want to delete account?"
            onConfirm={handleDelete}
            okText="Yes"
            cancelText="No"
          >
            <Button
              type="primary"
              style={{
                backgroundColor: 'black',
                borderColor: 'black',
              }}
              loading={deleteLoading}
            >
              Delete Account
            </Button>
          </Popconfirm>}
        >
          <Tabs
    defaultActiveKey="1"
    items={[
      {
        key: '1',
        label: 'Profile',
        children:             <div className='my-profile-container'>
        <Form layout='vertical' form={form} onFinish={finishHandler}>
            <Row>
                <Col span={24}>
                    <Form.Item 
                    label="Email"
                    style={{
                        marginBottom: '14px'
                    }}
                    name={'email'}
                    >
                        <Input prefix={<MailOutlined/>} defaultValue={userData?.email}  disabled />
                    </Form.Item>
                </Col>
                <Col span={24}>
                    <Form.Item 
                    label="Name"
                    style={{
                        marginBottom: '14px'
                    }}
                    name={'name'}
                    >
                        <Input prefix={<UserOutlined/>} defaultValue={userData?.name} />
                    </Form.Item>
                </Col>
                <Col span={24}>
                    <Button 
                    htmlType='submit' 
                    style={{ width: '100%', padding: '17px', backgroundColor: 'black', color: 'white' }}
                    loading={loading}
                    >Update Profile</Button>
                </Col>
            </Row>
        </Form>
    </div>,
        icon: <UserOutlined />,
      },
      {
        key: '2',
        label: "Password",
        children:     <div className='my-profile-container'>
        <Form 
          layout='vertical' 
          form={passForm} 
          onFinish={passwordChangeHandler}
        >
          <Row>
            <Col span={24}>
              <Form.Item
                label="Current Password"
                name="currentPassword"
                rules={[{ required: true, message: 'Please enter your current password!' }]}
                style={{ marginBottom: '14px' }}
              >
                <Input.Password 
                  prefix={<LockOutlined />} 
                  placeholder="Enter current password" 
                />
              </Form.Item>
            </Col>
  
            <Col span={24}>
              <Form.Item
                label="New Password"
                name="newPassword"
                rules={[
                  { required: true, message: 'Please enter a new password!' },
                  { min: 8, message: 'Password must be at least 8 characters!' },
                ]}
                style={{ marginBottom: '14px' }}
              >
                <Input.Password 
                  prefix={<LockOutlined />} 
                  placeholder="Enter new password" 
                />
              </Form.Item>
            </Col>
  
            <Col span={24}>
              <Form.Item
                label="Confirm Password"
                name="confirmPassword"
                dependencies={['newPassword']}
                rules={[
                  { required: true, message: 'Please confirm your new password!' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('newPassword') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('Passwords do not match!'));
                    },
                  }),
                ]}
                style={{ marginBottom: '14px' }}
              >
                <Input.Password 
                  prefix={<LockOutlined />} 
                  placeholder="Confirm new password" 
                />
              </Form.Item>
            </Col>
  
            {/* Submit Button */}
            <Col span={24}>
              <Button 
                htmlType='submit' 
                style={{ width: '100%', padding: '14px', backgroundColor: 'black', color: 'white' }}
                loading={loading}
              >
                Update Password
              </Button>
            </Col>
          </Row>
        </Form>
      </div>,
        icon: <KeyOutlined />,
      }
    ]}
  />
        </Card>
    );
};

export default MyProfile;
