'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { API_URL, MEDIA_BASE, NAME } from '@/constant/apiEndpoint';
import { Button, Col, Form, Input, message, Modal, QRCode, Row, Spin, Steps, Table } from 'antd';
import NoProduct from '../common/NoProduct';
import { CaretLeftOutlined, EnvironmentOutlined, PhoneOutlined, PrinterOutlined, UserOutlined } from '@ant-design/icons';
import { ORDER_STEPS, escapeHtml, formatDateTime, orderStatusLabel } from '@/utils/helper';
import { useAppContext } from '@/context/AppContext';


// What the customer pays: the API's total, after any coupon (demo-mode orders only have the
// subtotal, so it falls back to subtotal + delivery there).
const orderTotal = (order) =>
  order?.calculated?.total ??
  (order?.calculated?.subtotal || 0) + +(order?.orderedProducts?.[0]?.shippingPlace?.price || 0);

// Customers may cancel until the order is picked up.
const canCancel = (order) => Boolean(order?.canCancel ?? (!order?.cancelled && order?.status <= 2));

const MyOrder = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const detailsParam = searchParams.get('order_id');
  const [cancellationForm] = Form.useForm();
  const [orderDetails, setOrderDetails] = useState(null);
  const [orderList, setOrderList] = useState([]);
  // true until the first answer, so "No order yet" does not show while the session is restored.
  const [loading, setLoading] = useState(true);
  const [filterOrderList, setFilterOrderList] = useState('all');
  const [openCancelModal, setOpenCancelModal] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const { commonData, authReady, isLoggedIn } = useAppContext();

  useEffect(() => {
    // Order ids are 24 hex characters; anything else in the address goes back to the list.
    if (detailsParam && !/^[0-9a-f]{24}$/i.test(detailsParam)) {
      router.replace('/profile?tab=4');
    }
  }, [detailsParam, router]);


  useEffect(() => {
    // After a page load the access token comes back only when the first refresh answers.
    // order/by-user accepts guests, so asking earlier gets just this browser's orders (no 401 to
    // retry on) and misses the account's orders placed elsewhere. Ask again on sign-in or out.
    if (!authReady) return;

    const fetchOrdersList = async () => {
      setLoading(true);
      try {
        // This browser's orders (and the signed-in account's), newest first. The tabs are the
        // filter: cancelled, cash_on_delivery, card_payment, paid or unpaid.
        const params = { limit: 100, ...(filterOrderList !== "all" && { filter: filterOrderList }) };
        const response = await axios.get(API_URL + "order/by-user", { params });
        setOrderList(response?.data?.data || []);
        setOrderDetails(null); // Ensure list view is active
      } catch (error) {
        // console.error('Error fetching order list:', error);
      } finally {
        setLoading(false);
      }
    };

    const fetchOrderDetails = async () => {
      setLoading(true);
      try {
        const response = await axios.get(API_URL + "order/by-user", { params: { orderId: detailsParam } });
        setOrderDetails(response?.data?.data);
        setOrderList([]); // Ensure details view is active
      } catch (error) {
        // console.error('Error fetching order details:', error);
      } finally {
        setLoading(false);
      }
    };

    if (detailsParam) {
      fetchOrderDetails();
    } else {
      fetchOrdersList();
    }
  }, [filterOrderList, detailsParam, authReady, isLoggedIn]);

  const options = [
    { label: 'All', value: 'all' },
    { label: 'Cancelled', value: 'cancelled' },
    { label: 'Cash on delivery', value: 'cash_on_delivery' },
    { label: 'Card payment', value: 'card_payment' },
    { label: 'Paid', value: 'paid' },
    { label: 'Unpaid', value: 'unpaid' },
  ];

  const columns = [
    {
      title: 'Image',
      dataIndex: 'image',
      key: 'image',
      render: (_, fullData) => <img alt="" src={MEDIA_BASE + fullData?.product?.image} style={{ width: '60px', height: '60px' }} />,
    },
    {
      title: 'Title',
      dataIndex: 'title',
      key: 'title',
      render: (_, fullData) => (
        <span>
          {fullData?.product?.title}
          {fullData?.options ? <span className='cart-item-options'>{fullData.options}</span> : null}
        </span>
      ),
    },
    // {
    //   title: 'Ship To',
    //   dataIndex: 'ship_to',
    //   key: 'ship_to',
    //   render: (_, fullData) => <span>{fullData?.shippingPlace?.state}</span>
    // },
    // {
    //   title: 'Delivery Fee',
    //   dataIndex: 'delivery_fee',
    //   key: 'delivery_fee',
    //   render: (_, fullData) => <span>{fullData?.shippingPlace?.price}</span>
    // },
    {
      title: 'Quantity',
      dataIndex: 'quantity',
      key: 'quantity',
      render: (_, fullData) => <span>{fullData?.quantity}</span>
    },
    {
      title: 'Bundle offer',
      dataIndex: 'bundleOffer',
      key: 'bundleOffer',
      render: (_, fullData) => <span>{fullData?.bundleOffer}</span>
    },
    {
      title: 'Price',
      dataIndex: 'price',
      key: 'price',
      render: (_, fullData) => <p style={{ textAlign: 'right' }}>৳{fullData?.selling}</p>
    },
    {
      title: 'Total',
      dataIndex: 'total',
      key: 'total',
      render: (_, fullData) => <p style={{ textAlign: 'right' }}>৳{(+fullData?.selling * +fullData?.quantity).toFixed(2)}</p>
    },
  ];

  const cancelOrderHandler = async (payload) => {
    try {
      setCancelLoading(true)
      const response = await axios.post(API_URL + "cancellation/cancel-order", payload);
      if (response.data?.success) {
        message.success(response.data?.message);
        setOpenCancelModal(false);
        cancellationForm.resetFields();
        setOrderDetails((prev) => ({ ...prev, cancelled: true, canCancel: false, cancellation: { title: payload?.title, message: payload?.message } }));
      }

    } catch (error) {
      message.error(error?.response?.data?.message || 'Could not cancel the order. Please try again.');
    } finally {
      setCancelLoading(false);
    }
  };
  

  const handlePrint = () => {
    if (orderDetails) {
      const invoiceHTML = `
    <html>
  <head>
    <title>Invoice</title>
    <style>
      body {
        font-family: Arial, sans-serif;
        line-height: 1.6;
        padding: 20px;
      }

      .invoice-container {
        display: flex;
        flex-direction: column;
        border: 1px solid #ddd;
        padding: 20px;
        border-radius: 8px;
      }

      /* Header section */
      .header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 20px;
      }

      .header-left {
        text-align: left;
        width: 30%;
      }

      .header-middle {
        text-align: center;
        width: 40%;
      }

      .header-right {
        text-align: right;
        width: 30%;
      }

      /* Invoice Details */
      .invoice-details {
        margin-bottom: 20px;
      }

      .invoice-header {
        font-size: 18px;
        font-weight: bold;
        margin-bottom: 10px;
      }

      .invoice-item {
        margin-bottom: 10px;
      }

      /* Product Table */
      .product-table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 20px;
      }

      .product-table th,
      .product-table td {
        border: 1px solid #ddd;
        padding: 8px;
        text-align: left;
      }

      .product-table th {
        background-color: #f4f4f4;
      }

      /* Footer */
      .invoice-footer {
        margin-top: 20px;
        text-align: right;
      }

      .summary-item {
        margin-top: 5px;
        font-weight: bold;
      }
    </style>
  </head>
  <body>
    <div class="invoice-container">
      <div class="header">
        <!-- Left Section: Customer Details -->
        <div class="header-left">
          <div><strong>Customer:</strong> ${escapeHtml(orderDetails?.address?.name)}</div>
          <div><strong>Phone:</strong> ${escapeHtml(orderDetails?.address?.phone)}</div>
        </div>

        <!-- Middle Section: Logo, Contact Info -->
        <div class="header-middle">
          <div><img src="${MEDIA_BASE}${commonData?.siteSetting?.headerLogo}" alt="Logo" style="width: 100px; height: auto;" /></div>
          <div><strong>Phone:</strong>01313-588800</div>
        </div>

        <!-- Right Section: Order Details -->
        <div class="header-right">
          <div><strong>Order ID:</strong> ${orderDetails?.orderNumber}</div>
          <div><strong>Total Amount:</strong> ৳${orderTotal(orderDetails)}</div>
        </div>
      </div>

      <!-- Product Table -->
      <div class="invoice-details">
        <div class="invoice-header">Purchased Products</div>
        <table class="product-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Price</th>
              <th>Quantity</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${orderDetails?.orderedProducts?.map(
              (item) => `
              <tr>
                <td>${escapeHtml(item?.product?.title)}${item?.options ? `<br><small>${escapeHtml(item.options)}</small>` : ''}</td>
                <td>৳${item?.product?.offered}</td>
                <td>${item?.quantity}</td>
                <td>৳${(item?.product?.offered * item?.quantity).toFixed(2)}</td>
              </tr>
            `
            ).join('')}
          </tbody>
        </table>
      </div>

      <!-- Footer Summary -->
      <div class="invoice-footer">
        <div class="summary-item"><strong>Subtotal:</strong> ৳${orderDetails?.calculated?.subtotal}</div>
        <div class="summary-item"><strong>Delivery fee:</strong> ৳${orderDetails?.orderedProducts[0]?.shippingPlace?.price}</div>
        ${orderDetails?.calculated?.discount > 0 ? `<div class="summary-item"><strong>Coupon (${orderDetails?.calculated?.coupon}):</strong> −৳${orderDetails?.calculated?.discount}</div>` : ''}
        <div class="summary-item"><strong>Total Amount:</strong> ৳${orderTotal(orderDetails)}</div>
      </div>
    </div>
  </body>
</html>

      `;
  
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.open();
        printWindow.document.write(invoiceHTML);
        printWindow.document.close();
  
        printWindow.print();
  
        printWindow.onafterprint = () => {
          printWindow.close();
        };
  
        printWindow.onbeforeunload = () => {
          printWindow.close();
        };
      }
    }
  };
    


  return (
    <>
      <Spin spinning={loading} style={{ position: 'relative' }}>
        {!detailsParam && !orderDetails ? (
          <div className='order-list-details-container'>
            <div className='order-list-filter-container'>
              {options.map((itm) => (
                <span
                  key={itm.value}
                  style={{
                    background: filterOrderList === itm.value ? '#eefaf4' : '#ddd',
                  }}
                  onClick={() => setFilterOrderList(itm.value)}
                >
                  {itm.label}
                </span>
              ))}
            </div>

            <div className='order-list-container'>
              {orderList.length ? (
                orderList.map((itm) => (
                  <div key={itm.id} className='order-list-card'>
                    <div className='first'>
                      <div>
                        <span>
                          Order <Link href={`/profile?tab=4&order_id=${itm.id}`}>#{itm.orderNumber}</Link>
                        </span>
                        <span>Placed on {formatDateTime(itm.createdAt)}</span>
                      </div>
                      <p>
                        <Link
                          href={`/profile?tab=4&order_id=${itm.id}`}
                          style={{ color: '#17A2BB !important' }}
                        >
                          Manage Order
                        </Link>
                      </p>
                    </div>
                    <div style={{ borderTop: '1px solid #ddd', borderBottom: '1px solid #ddd' }}>
                      {itm.orderedProducts?.slice(0, 1)?.map((itm2) => (
                        <div className='second' key={itm2.id}>
                          <div>
                            <img src={MEDIA_BASE + itm2.product?.image} alt="" />
                          </div>
                          <div>
                            <div>
                              <h4>{itm2.product?.title}</h4>
                              {itm2.options ? <span className='cart-item-options'>{itm2.options}</span> : null}
                            </div>
                            <div>
                              <span>
                                <span>Qty</span> {itm2.quantity}
                              </span>
                              <span>
                                <span>Price</span> ৳{itm2.selling}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                      {itm.orderedProducts?.length > 1 && (
                        <p style={{ padding: '4px 0px 4px 20px' }}>
                          {itm.orderedProducts.length - 1} more products...
                        </p>
                      )}
                    </div>
                    <div className='third'>
                      <span>
                        Shipping status <span>{orderStatusLabel(itm)}</span>
                      </span>
                      <span>
                        Payment status <span>{itm.paymentDone ? 'Paid' : 'Unpaid'}</span>
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                !loading && <NoProduct text='No order yet.' />
              )}
            </div>
          </div>
        ) : (
          <div className='order-details-main-container'>
            {orderDetails?.id ? (
              <div className='order-details-container'>
                <div className='first'>
                  <div>
                    <span><UserOutlined /> <b>{orderDetails?.address?.name}</b></span>
                    <span><EnvironmentOutlined /> {orderDetails?.address?.address1}</span>
                    <span><PhoneOutlined /> {orderDetails?.address?.phone}</span>
                  </div>
                  <div>
                    <span><b>Order</b></span>
                    <span>:</span>
                    <span>#{orderDetails?.orderNumber}</span>

                    <span><b>Delivery status</b></span>
                    <span>:</span>
                    <span>{orderStatusLabel(orderDetails)}</span>

                    <span><b>Order method</b></span>
                    <span>:</span>
                    <span>{orderDetails?.orderMethod === 2 ? "Cash on delivery" : ""}</span>

                    <span><b>Order date</b></span>
                    <span>:</span>
                    <span>{formatDateTime(orderDetails?.createdAt)}</span>

                    <span><b>Order amount</b></span>
                    <span>:</span>
                    <span>৳{orderTotal(orderDetails)}</span>

                    <span><b>Payment status</b></span>
                    <span>:</span>
                    <span>{orderDetails?.paymentDone ? "Paid" : "Unpaid"}</span>
                  </div>
                </div>
                <div className='steps-container'>
                  <Steps
                    current={orderDetails?.status - 1}
                    status={orderDetails?.cancelled ? 'error' : undefined}
                    labelPlacement="vertical"
                    items={ORDER_STEPS.map((title) => ({ title }))}
                  />
                </div>
                <div className='order-details-table'>
                  <Table
                    columns={columns}
                    rowKey="id"
                    dataSource={orderDetails?.orderedProducts}
                    pagination={false}
                    scroll={{ x: 'scroll' }}
                    style={{ width: '100%' }}
                    summary={() => {
                      return (
                        <Table.Summary fixed>
                          <Table.Summary.Row>
                            <Table.Summary.Cell colSpan={5} align="right">
                              Subtotal
                            </Table.Summary.Cell>
                            <Table.Summary.Cell align='right'>৳{orderDetails?.calculated?.subtotal}</Table.Summary.Cell>
                          </Table.Summary.Row>
                          <Table.Summary.Row>
                            <Table.Summary.Cell colSpan={5} align="right">
                              Shipping Cost
                            </Table.Summary.Cell>
                            <Table.Summary.Cell align='right'>৳{orderDetails?.orderedProducts[0]?.shippingPlace?.price}</Table.Summary.Cell>
                          </Table.Summary.Row>
                          {orderDetails?.calculated?.discount > 0 && (
                            <Table.Summary.Row>
                              <Table.Summary.Cell colSpan={5} align="right">
                                Coupon ({orderDetails?.calculated?.coupon})
                              </Table.Summary.Cell>
                              <Table.Summary.Cell align='right'>−৳{orderDetails?.calculated?.discount}</Table.Summary.Cell>
                            </Table.Summary.Row>
                          )}
                          <Table.Summary.Row>
                            <Table.Summary.Cell colSpan={5} align="right">
                              <strong>Total</strong>
                            </Table.Summary.Cell>
                            <Table.Summary.Cell align='right'>
                              <strong>৳{orderTotal(orderDetails)}</strong>
                            </Table.Summary.Cell>
                          </Table.Summary.Row>
                        </Table.Summary>
                      )
                    }}
                  />
                  <div style={{
                    marginTop: '15px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    columnGap: '18px'
                  }}>
                    <Button icon={<PrinterOutlined/>} onClick={handlePrint}>
                      Print
                    </Button>
                    <Button
                      icon={<CaretLeftOutlined />}
                      onClick={() => router.push('/profile?tab=4')}
                    >Back</Button>
                    {
                      orderDetails?.cancelled ?
                        <Button
                          type='primary'
                          style={{ background: 'black' }}
                          onClick={() => {
                            setOpenCancelModal(true);
                            cancellationForm.setFieldValue('title', orderDetails?.cancellation?.title);
                            cancellationForm.setFieldValue('message', orderDetails?.cancellation?.message);
                          }}
                        >View cancellation message</Button> :
                        canCancel(orderDetails) ?
                        <Button
                          type='primary'
                          style={{ background: 'black' }}
                          onClick={() => setOpenCancelModal(true)}
                        >Cancel this Order</Button> : null
                    }

                  </div>
                </div>
              </div>
            ) : (
              !loading && <NoProduct text='Order details not found.' />
            )}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <QRCode
                errorLevel="H"
                value={`${NAME}\n01313-588800\n66/3, Senpara Parbata, (Meglonia Building Back Site),Mirpur-10, Dhaka, Bangladesh\n\nOrder\nOrder No: #${orderDetails?.orderNumber}\nAmount: ${Number(orderTotal(orderDetails)).toFixed(2)}\nStatus: ${orderDetails?.paymentDone ? "Paid" : "Unpaid"}`}
                icon="/images/logo-mark.png"
              />
            </div>
          </div>
        )}
        <a className='whatsapp-icon' href={`https://wa.me/+8801829003004?text=Hi, I want to purchase a product`}>
          <img alt="WhatsApp" src='/icon/whatsapp.svg' />
        </a>
      </Spin>
      <Modal
        title="Cancellation Message"
        open={openCancelModal}
        onCancel={() => {
          setOpenCancelModal(false);
          cancellationForm.resetFields();
        }}
        okText='Send message'
        okButtonProps={{
          disabled: orderDetails?.cancelled === true,
          style: {
            background: 'black',
            color: 'white'
          }
        }}
        onOk={() => {
          cancellationForm
            .validateFields()
            .then((values) => {
              cancelOrderHandler({
                orderId: orderDetails?.id,
                title: values.title,
                message: values.message,
              });
            })
            .catch((error) => {
              // console.error("Validation Failed:", error);
            });
        }}
      >
        <Spin spinning={cancelLoading}>
          <Form layout='vertical' form={cancellationForm}>
            <Row gutter={[12, 12]}>
              <Col span={24}>
                <Form.Item
                  name={'title'}
                  label="Title"
                  rules={[
                    {
                      required: true,
                      message: "Title is required"
                    }
                  ]}
                  style={{
                    margin: '0'
                  }}
                >
                  <Input placeholder='Enter cancellation title' />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name={'message'}
                  label="Message"
                  rules={[
                    {
                      required: true,
                      message: "Message is required"
                    }
                  ]}
                >
                  <Input.TextArea rows={6} placeholder='Enter message' />
                </Form.Item>
              </Col>
            </Row>
          </Form>
        </Spin>
      </Modal>
    </>
  );
};

export default MyOrder;
