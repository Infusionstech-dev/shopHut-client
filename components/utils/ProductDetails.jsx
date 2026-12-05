'use client';

import { Button, Checkbox, Col, Drawer, Dropdown, Form, message, Pagination, Rate, Row, Select, Space, Tag, Typography } from 'antd';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import ProductSearchPrice from '../Input/ProductSearchPrice';
import ProductCard from '../common/ProductCard';
import { useRouter, useSearchParams } from 'next/navigation';
import NoProduct from '../common/NoProduct';
import { API_URL } from '@/constant/apiEndpoint';
import { useAppContext } from '@/context/AppContext';
import axios from 'axios';
import { CaretDownOutlined, CaretUpOutlined, DoubleLeftOutlined, DownOutlined, StarOutlined, SwapOutlined } from '@ant-design/icons';

// Products per page, as the Django storefront showed them (v2's default page is 20).
const PAGE_SIZE = 40;

const ProductDetails = ({ categories, brands }) => {
    const router = useRouter();
    const [brandForm] = Form.useForm();
    const [minmaxForm] = Form.useForm();
    const [shippingForm] = Form.useForm();
    const [collectionForm] = Form.useForm();
    const [sortbyForm] = Form.useForm();
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [allProducts, setAllProducts] = useState({ products: [], meta: null });
    // Where this page of results starts and ends, for "Showing 41 to 80 of 134".
    const firstShown = allProducts.meta ? (allProducts.meta.page - 1) * allProducts.meta.limit + 1 : 0;
    const lastShown = firstShown + allProducts.products.length - 1;
    const searchParams = useSearchParams()
    const queryParams = Object.fromEntries(searchParams.entries());
    // The navbar search sends ?q=; older links use ?search= (GET all reads both, q first).
    const searchText = (queryParams.q || queryParams.search || '').trim();
    // Set from the URL by the effect below; starting empty avoids a stray
    // unfiltered request racing the filtered one on first load.
    const [apiUrls, setApiUrls] = useState(null);
    const [loading, setLoading] = useState(false);
    const [haveCategories, setCategories] = useState({});
    const [rating, setRating] = useState(null);
    const { commonData } = useAppContext();

    // The home page rails (ids 1-3), named as in the admin panel.
    const collections = commonData?.collections?.length
        ? commonData.collections.map(itm => ({ id: String(itm.id), title: itm.title }))
        : [{ id: '1', title: 'Products' }, { id: '2', title: 'Trending Products' }, { id: '3', title: 'Top Selling Products' }];


    const items = [
        {
            value: 'featured',
            label: "Featured",
            icon: <SwapOutlined />,
        },
        {
            value: 'price_low_to_high',
            label: "Price low to high",
            icon: <CaretUpOutlined />,
        },
        {
            value: 'price_high_to_low',
            label: "Price high to low",
            icon: <CaretDownOutlined />,
        },
        {
            value: 'avg_customer_review',
            label: "Avg. Customer review",
            icon: <StarOutlined />,
        }
    ];

    useEffect(() => {
        if (Object.keys(queryParams)?.length) {
            if (queryParams?.brand) {
                const tempSelectedBrand = queryParams?.brand.split(',');
                brandForm.setFieldValue('brand', tempSelectedBrand);
            }
            // The home page's "Show all" links use ?collections=<id>.
            const pickedCollections = queryParams?.collection || queryParams?.collections;
            if (pickedCollections) {
                collectionForm.setFieldValue('collection', pickedCollections.split(','));
            }

            if (queryParams?.min || queryParams?.max) {
                minmaxForm.setFieldsValue({ min: queryParams?.min, max: queryParams?.max });
            }

            if (queryParams?.rating) {
                setRating(queryParams?.rating);
            }
            if (queryParams?.shipping) {
                shippingForm.setFieldValue('shipping', queryParams?.shipping);
            }
            if (queryParams?.sortby) {
                sortbyForm.setFieldValue('sortby', queryParams?.sortby);
            }

            setApiUrls(`all?${new URLSearchParams({ ...queryParams, limit: PAGE_SIZE }).toString()}`);
        } else {
            setApiUrls(`all?limit=${PAGE_SIZE}`);
        }
    }, [searchParams]);




    useEffect(() => {
        // Ignore responses for filters the user has already moved away from.
        let ignore = false;
        const fetchData = async () => {
            if (apiUrls) {
                try {
                    setLoading(true);
                    const api = `${API_URL}${apiUrls}`;
                    const response = await axios.get(api);
                    if (ignore) return;
                    // The page of products in data.result, its numbers in meta.
                    setAllProducts({ products: response?.data?.data?.result || [], meta: response?.data?.meta || null });
                    if (response?.data?.data?.category?.id) {
                        setCategories(response?.data?.data?.category)
                    }
                    

                } catch (error) {
                    
                } finally {
                    if (!ignore) setLoading(false);
                }
            }
        };

        fetchData();
        return () => { ignore = true; };
    }, [apiUrls]);

    const brandValueChangeHandler = (val) => {
        const currentUrl = new URL(window.location.href);
        const params = new URLSearchParams(currentUrl.search);
        if (val?.length) {
            params.set('brand', val.join(','));
        } else {
            params.delete('brand');
        }
        router.push(`${currentUrl.pathname}?${params.toString()}`);
    };

    const categorySubmitHandler = (itm) => {
        const currentUrl = new URL(window.location.href);
        const params = new URLSearchParams(currentUrl.search);
        params.set('category', itm?.slug);
        router.push(`${currentUrl.pathname}?${params.toString()}`);
    }
    const goBackHandler = () => {
        const currentUrl = new URL(window.location.href);
        const params = new URLSearchParams(currentUrl.search);
        params.delete('category');
        setCategories({})
        router.push(`${currentUrl.pathname}?${params.toString()}`);
    };
    const minmaxSubmitHandler = (val) => {
        const currentUrl = new URL(window.location.href);
        const params = new URLSearchParams(currentUrl.search);

        if (val.min) {
            params.set('min', val.min);
        } else {
            params.delete('min');
        }

        if (val.max) {
            params.set('max', val.max);
        } else {
            params.delete('max');
        }
        router.push(`${currentUrl.pathname}?${params.toString()}`);
    }

    const ratingChangeHandler = (val) => {
        const currentUrl = new URL(window.location.href);
        const params = new URLSearchParams(currentUrl.search);

        params.set('rating', val);
        router.push(`${currentUrl.pathname}?${params.toString()}`);
        setRating(val)
    }

    const clearReviewHandler = () => {
        const currentUrl = new URL(window.location.href);
        const params = new URLSearchParams(currentUrl.search);
        params.delete('rating');
        router.push(`${currentUrl.pathname}?${params.toString()}`);
        setRating(null)
    }

    const shippingChangeHandler = (val) => {
        const currentUrl = new URL(window.location.href);
        const params = new URLSearchParams(currentUrl.search);
        if (val?.length) {
            params.set('shipping', val[0]);
        } else {
            params.delete('shipping');
        }
        router.push(`${currentUrl.pathname}?${params.toString()}`);
    }
    const collectionChangeHandler = (val) => {
        const currentUrl = new URL(window.location.href);
        const params = new URLSearchParams(currentUrl.search);
        params.delete('collections');
        if (val?.length) {
            params.set('collection', val.join(','));
        } else {
            params.delete('collection');
        }
        router.push(`${currentUrl.pathname}?${params.toString()}`);
    }

    const handleSortByChange = (val) => {
        const currentUrl = new URL(window.location.href);
        const params = new URLSearchParams(currentUrl.search);
        if (val?.length) {
            params.set('sortby', val);
        } else {
            params.delete('sortby');
        }
        router.push(`${currentUrl.pathname}?${params.toString()}`);
    }

    const pageChangeHandler = (page) => {
        const currentUrl = new URL(window.location.href);
        const params = new URLSearchParams(currentUrl.search);
        params.set('page', page);
        router.push(`${currentUrl.pathname}?${params.toString()}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    return (
        <>
            <div className='products-page-main-container'>
                <div className='products-results'>
                    <div className='container'>
                        {
                            allProducts.meta?.total && allProducts.products.length ?
                                <p>Showing {firstShown} to {lastShown} of {allProducts.meta.total} results for <b>{`"${searchText || (haveCategories?.id ? haveCategories?.title : "Discover")}"`}</b></p> : <p>No results found</p>
                        }
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                            <span style={{ marginRight: '10px' }}>Sort By</span>
                            <Form form={sortbyForm}>
                                <Form.Item name={'sortby'} style={{ margin: '0' }}>
                                    <Select
                                        defaultValue="featured"
                                        style={{
                                            minWidth: 120,
                                            maxWidth: 'max-content',
                                        }}
                                        onChange={handleSortByChange}
                                        options={items}
                                    />
                                </Form.Item>
                            </Form>
                        </div>
                        <div>
                            <Form form={sortbyForm}>
                                <Form.Item name={'sortby'} style={{ margin: '0' }}>
                                    <Select
                                        defaultValue="featured"
                                        style={{
                                            minWidth: 120,
                                            maxWidth: 'max-content',
                                        }}
                                        onChange={handleSortByChange}
                                        options={items}
                                    />
                                </Form.Item>
                            </Form>
                            <Button onClick={() => setDrawerOpen(true)}>Filter</Button>
                        </div>
                    </div>
                </div>

                <div className='container products-container'>
                    <div className='products-sidebar'>
                        {
                            haveCategories?.id ?
                                <Space direction='vertical'>
                                    <Space
                                        size={2}
                                        onClick={goBackHandler}
                                        style={{
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <DoubleLeftOutlined style={{ fontSize: '13px' }} />
                                        <span style={{ fontSize: '13px' }}>Go Back</span>
                                    </Space>
                                    <Space direction='vertical' size={8} style={{ marginTop: '15px' }}>
                                        <p
                                            style={{ fontSize: '15px' }}
                                            onClick={() => categorySubmitHandler(haveCategories)}
                                        >
                                            {haveCategories?.title}
                                        </p>
                                        <Space
                                            direction='vertical'
                                            size={15}
                                            className='products-sidebar-categories-container'
                                            style={{
                                                marginLeft: '15px'
                                            }}
                                        >
                                            {
                                                haveCategories?.child?.map(itm => {
                                                    return (
                                                        <p key={itm?.id} onClick={() => categorySubmitHandler(itm)}>
                                                            {itm?.title}
                                                        </p>
                                                    )
                                                })
                                            }
                                        </Space>
                                    </Space>
                                </Space>
                                :
                                <Space direction='vertical' size={15} className='products-sidebar-categories-container'>
                                    {
                                        categories?.data?.slice(0, 12).map(itm => {
                                            return (
                                                <p key={itm?.id} onClick={() => categorySubmitHandler(itm)}>
                                                    {itm?.title}
                                                </p>
                                            )
                                        })
                                    }
                                </Space>
                        }
                        <Space direction='vertical' size={10} style={{ marginTop: '20px' }}>
                            <Typography.Title level={5} style={{ margin: '0' }}>Price</Typography.Title>
                            <ProductSearchPrice form={minmaxForm} minmaxSubmitHandler={minmaxSubmitHandler} />
                        </Space>
                        <Space direction='vertical' size={10} style={{ marginTop: '20px' }}>
                            <Space>
                                <Typography.Title level={5} style={{ margin: '0' }}>Reviews</Typography.Title>
                                {
                                    rating ?
                                        <Tag color='red' style={{ cursor: 'pointer' }} onClick={clearReviewHandler}>Clear</Tag> : ''
                                }
                            </Space>
                            <Space direction='vertical'>
                                <Space>
                                    <Rate onChange={ratingChangeHandler} value={rating || 3} />
                                </Space>
                            </Space>
                        </Space>
                        <Space direction='vertical' style={{ marginTop: '20px' }}>
                            <Typography.Title level={5} style={{ margin: '0' }}>Brands</Typography.Title>
                            <Form form={brandForm}>
                                <Form.Item name={'brand'}>
                                    <Checkbox.Group
                                        className='check'
                                        onChange={brandValueChangeHandler}
                                    >
                                        <Row gutter={[0, 7]}>
                                            {
                                                brands?.data?.map(itm => {
                                                    return (
                                                        <Col span={24} key={itm?.id}>
                                                            <Checkbox value={String(itm?.id)}>
                                                                {itm?.title}
                                                            </Checkbox>
                                                        </Col>
                                                    )
                                                })
                                            }
                                        </Row>
                                    </Checkbox.Group>
                                </Form.Item>
                            </Form>
                        </Space>
                        <Space direction='vertical' style={{ marginTop: '20px' }}>
                            <Typography.Title level={5} style={{ margin: '0' }}>Collections</Typography.Title>
                            <Form form={collectionForm}>
                                <Form.Item name='collection'>
                                    <Checkbox.Group
                                        className='check'
                                        onChange={collectionChangeHandler}
                                    >
                                        <Row gutter={[0, 7]}>
                                            {
                                                collections.map(itm => {
                                                    return (
                                                        <Col span={24} key={itm?.id}>
                                                            <Checkbox value={itm?.id}>
                                                                {itm?.title}
                                                            </Checkbox>
                                                        </Col>
                                                    )
                                                })
                                            }
                                        </Row>
                                    </Checkbox.Group>
                                </Form.Item>
                            </Form>
                        </Space>
                        <Space direction='vertical' style={{ marginTop: '20px' }}>
                            <Typography.Title level={5} style={{ margin: '0' }}>Shipping Options</Typography.Title>
                            <Form form={shippingForm} >
                                <Form.Item name={'shipping'}>
                                    <Checkbox.Group
                                        className='check'
                                        onChange={shippingChangeHandler}
                                    >
                                        <Row gutter={[0, 7]}>
                                            <Col span={24}>
                                                <Checkbox value={'1'}>
                                                    Bangladesh
                                                </Checkbox>
                                            </Col>
                                        </Row>
                                    </Checkbox.Group>
                                </Form.Item>
                            </Form>
                        </Space>
                    </div>
                    {
                        allProducts.products.length ?
                            <div className='products-all'>
                                {
                                    allProducts.products.map(itm => {
                                        return <ProductCard
                                            isBlackBg={false}
                                            isBorder={false}
                                            data={itm}
                                            key={itm?.id}
                                        />
                                    })
                                }
                            </div> :
                            <NoProduct />
                    }
                </div>
                {
                    allProducts.meta?.totalPages > 1 ?
                        <Row className='container'>
                            <Col span={24} style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginTop: '15px' }}>
                                <Pagination
                                    current={allProducts.meta.page}
                                    pageSize={allProducts.meta.limit}
                                    total={allProducts.meta.total}
                                    showSizeChanger={false}
                                    onChange={pageChangeHandler}
                                />
                            </Col>
                        </Row> : ''
                }
            </div>
            <Drawer
                title={false}
                placement={'bottom'}
                // maskClosable={true}
                onClose={() => setDrawerOpen(false)}
                open={drawerOpen}
                key={'bottom'}
                styles={{
                    header: {
                        padding: '5px'
                    }
                }}
            >
                {/* <div className='products-sidebar-categories-container-drawer'> */}
                {/* {
                        categories?.data?.slice(0, 12).map(itm => {
                            return (
                                <Link href={'/'} key={itm?.id}>
                                    {itm?.title}
                                </Link>
                            )
                        })
                    } */}
                {
                    haveCategories?.id ?
                        <Space direction='vertical'>
                            <Space
                                size={2}
                                onClick={goBackHandler}
                                style={{
                                    cursor: 'pointer'
                                }}
                            >
                                <DoubleLeftOutlined style={{ fontSize: '13px' }} />
                                <span style={{ fontSize: '13px' }}>Go Back</span>
                            </Space>
                            <Space direction='vertical' size={8} style={{ marginTop: '15px' }}>
                                <p
                                    style={{ fontSize: '15px' }}
                                    onClick={() => categorySubmitHandler(haveCategories)}
                                >
                                    {haveCategories?.title}
                                </p>
                                <Space
                                    direction='vertical'
                                    size={15}
                                    className='products-sidebar-categories-container'
                                    style={{
                                        marginLeft: '15px'
                                    }}
                                >
                                    {
                                        haveCategories?.child?.map(itm => {
                                            return (
                                                <p key={itm?.id} onClick={() => categorySubmitHandler(itm)}>
                                                    {itm?.title}
                                                </p>
                                            )
                                        })
                                    }
                                </Space>
                            </Space>
                        </Space>
                        :
                        <div className='products-sidebar-categories-container-drawer'>
                            {
                                categories?.data?.slice(0, 12).map(itm => {
                                    return (
                                        <p key={itm?.id} onClick={() => categorySubmitHandler(itm)}>
                                            {itm?.title}
                                        </p>
                                    )
                                })
                            }
                        </div>
                }
                {/* </div> */}
                <Space direction='vertical' size={10} style={{ marginTop: '20px' }}>
                    <Typography.Title level={5} style={{ margin: '0' }}>Price</Typography.Title>
                    <ProductSearchPrice form={minmaxForm} minmaxSubmitHandler={minmaxSubmitHandler} />
                </Space>
                <Space direction='vertical' size={10} style={{ marginTop: '20px' }} className='drawer-rating-container'>
                    <Space>
                        <Typography.Title level={5} style={{ margin: '0' }}>Reviews</Typography.Title>
                        {
                            rating ?
                                <Tag color='red' style={{ cursor: 'pointer' }} onClick={clearReviewHandler}>Clear</Tag> : ''
                        }
                    </Space>
                    <Space direction='vertical'>
                        <Space>
                            <Rate onChange={ratingChangeHandler} value={rating || 3} />
                        </Space>
                    </Space>
                </Space>
                <Space direction='vertical' style={{ marginTop: '20px' }}>
                    <Typography.Title level={5} style={{ margin: '0' }}>Brands</Typography.Title>
                    <Form form={brandForm}>
                        <Form.Item name={'brand'}>
                            <Checkbox.Group
                                className='check'
                                onChange={brandValueChangeHandler}
                            >
                                <Row gutter={[0, 7]}>
                                    {
                                        brands?.data?.map(itm => {
                                            return (
                                                <Col span={24} key={itm?.id}>
                                                    <Checkbox value={String(itm?.id)}>
                                                        {itm?.title}
                                                    </Checkbox>
                                                </Col>
                                            )
                                        })
                                    }
                                </Row>
                            </Checkbox.Group>
                        </Form.Item>
                    </Form>
                </Space>
                <Space direction='vertical' style={{ marginTop: '20px' }}>
                    <Typography.Title level={5} style={{ margin: '0' }}>Collections</Typography.Title>
                    <Form form={collectionForm}>
                        <Form.Item name='collection'>
                            <Checkbox.Group
                                className='check'
                                onChange={collectionChangeHandler}
                            >
                                <Row gutter={[0, 7]}>
                                    {
                                        collections.map(itm => {
                                            return (
                                                <Col span={24} key={itm?.id}>
                                                    <Checkbox value={itm?.id}>
                                                        {itm?.title}
                                                    </Checkbox>
                                                </Col>
                                            )
                                        })
                                    }
                                </Row>
                            </Checkbox.Group>
                        </Form.Item>
                    </Form>
                </Space>
                <Space direction='vertical' style={{ marginTop: '20px' }}>
                    <Typography.Title level={5} style={{ margin: '0' }}>Shipping Options</Typography.Title>
                    <Form form={shippingForm} >
                        <Form.Item name={'shipping'}>
                            <Checkbox.Group
                                className='check'
                                onChange={shippingChangeHandler}
                            >
                                <Row gutter={[0, 7]}>
                                    <Col span={24}>
                                        <Checkbox value={'1'}>
                                            Bangladesh
                                        </Checkbox>
                                    </Col>
                                </Row>
                            </Checkbox.Group>
                        </Form.Item>
                    </Form>
                </Space>
            </Drawer>
        </>
    );
};

export default ProductDetails;