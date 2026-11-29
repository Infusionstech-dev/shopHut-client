import { Button, Col, Form, Input, Row, Space } from 'antd';
import React from 'react';

const ProductSearchPrice = ({form, minmaxSubmitHandler}) => {

    return (
        <Form form={form} onFinish={minmaxSubmitHandler}>
            <Row>
                <Col span={24}>
                    <Space.Compact size="large">
                        <Form.Item name={'min'} style={{ marginBottom: '0' }}>
                            <Input addonBefore={"৳"} placeholder='Min' type='number' />
                        </Form.Item>
                        <Form.Item name={'max'} style={{ marginBottom: '0' }}>
                            <Input placeholder='Max' type='number' />
                        </Form.Item>
                    </Space.Compact>
                </Col>
                <Col span={24}>
                    <Button htmlType='submit' style={{ width: '100%', marginTop: '8px' }}>Go</Button>
                </Col>
            </Row>
        </Form>
    );
};

export default ProductSearchPrice;