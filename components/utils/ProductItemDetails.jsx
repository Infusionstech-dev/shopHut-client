'use client';

import Breadcrumbs from '@/components/common/Breadcrumbs';
import { API_URL, MEDIA_BASE } from '@/constant/apiEndpoint';
import { CaretDownOutlined, FacebookFilled, LockOutlined, PinterestFilled, TwitterCircleFilled, WhatsAppOutlined } from '@ant-design/icons';
import { Button, message, Popover, Radio, Tag } from 'antd';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import { Rating } from 'react-simple-star-rating';
import Slider from 'react-slick';
import { DELIVERY_DAYS, formatDate, getLocalToken, numberFormat } from '@/utils/helper';
import SuggestedProducts from '../Home/SuggestedProducts';
import { useAppContext } from '@/context/AppContext';
import axios from 'axios';
import { useRouter } from 'next/navigation';

const ProductItemDetails = ({ productDetails, suggestionProducts }) => {
    const [productDetailsData, setProductDetailsData] = useState(null)
    const [loading, setLoading] = useState(false);
    const [wishlistLoading, setWishlistLoading] = useState(false);
    const router = useRouter();
    const { fetchCartCount, wishList, setWishList } = useAppContext();
    const [isExpanded, setIsExpanded] = useState(false);
    const [zoomData, setZoomData] = useState({
        isZoomed: false,
        backgroundPosition: '0% 0%',
        image: null,
    });
    const [cursorPosition, setCursorPosition] = useState({ x: 0, y: 0 });

    const handleMouseMove = (e, image) => {
        const { left, top, width, height } = e.target.getBoundingClientRect();
        const x = ((e.pageX - left) / width) * 100;
        const y = ((e.pageY - top) / height) * 100;
        setZoomData({
            isZoomed: true,
            backgroundPosition: `${x}% ${y}%`,
            image,
        });
        setCursorPosition({
            x: e.pageX - left,  // Adjust the x to be relative to the image container
            y: e.pageY - top,   // Adjust the y to be relative to the image container
        });
    };

    const handleMouseLeave = () => {
        setZoomData({ isZoomed: false, backgroundPosition: '0% 0%', image: null });
        setCursorPosition({ x: 0, y: 0 });
    };


    useEffect(() => {
        if (productDetails?.data?.id) {
            productDetails.data.cart_quantity = 1;
            if(productDetails?.data?.images?.length){
                productDetails.data.images = [{ id: 1000001, image: productDetails?.data?.image }, ...productDetails?.data?.images];
            } else {
                productDetails.data.images = [{ id: 1000001, image: productDetails?.data?.image }]
            }
            
            setProductDetailsData(productDetails?.data)
        }
    }, [productDetails?.data])

    const settings = {
        customPaging: function (i) {

            return (
                <img
                    src={`${MEDIA_BASE}${productDetailsData?.images[i]?.image}`}
                    style={{
                        width: '100%',
                        height: '100%'
                    }}
                />
            );
        },
        dots: true,
        dotsClass: "slick-dots slick-thumb",
        infinite: productDetailsData?.images?.length > 1 ? true : false,
        speed: 500,
        slidesToShow: 1,
        slidesToScroll: 1
    };


    const quantityDecrementHandler = () => {
        const newProductDetailsData = structuredClone(productDetailsData);

        //   if (newProductDetailsData?.attribute?.length) {
        //     const allAttributesSelected = newProductDetailsData.attribute.every(
        //       (attr) => attr?.selected
        //     );

        //     if (!allAttributesSelected) {
        //       message.warning('Please select all attributes first.');
        //       return;
        //     }
        //   }

        if (newProductDetailsData?.cart_quantity > 1) {
            newProductDetailsData.cart_quantity -= 1;
        } else {
            message.warning('Quantity cannot be less than 1.');
            return;
        }
        setProductDetailsData(newProductDetailsData);
    };

    const quantityIncrementHandler = () => {
        const newProductDetailsData = structuredClone(productDetailsData);
      
        if (
          newProductDetailsData?.cart_quantity >= 
          (newProductDetailsData?.inventory?.[0]?.quantity || 0)
        ) {
          message.error('Insufficient quantity available');
          return;
        }
      
        newProductDetailsData.cart_quantity =
          (newProductDetailsData?.cart_quantity || 0) + 1;
      
        setProductDetailsData(newProductDetailsData);
      };
      

    const handleShare = (platform) => {
        const productUrl = encodeURIComponent(window.location.href);
        const productTitle = encodeURIComponent(productDetailsData?.title || 'Check out this product');
        const productImage = encodeURIComponent(MEDIA_BASE + productDetailsData?.image);

        let shareUrl = '';

        switch (platform) {
            case 'facebook':
                shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${productUrl}`;
                break;
            case 'twitter':
                shareUrl = `https://twitter.com/intent/tweet?url=${productUrl}&text=${productTitle}`;
                break;
            case 'pinterest':
                shareUrl = `https://pinterest.com/pin/create/button/?url=${productUrl}&media=${productImage}&description=${productTitle}`;
                break;
            default:
                return;
        }

        window.open(shareUrl, '_blank', 'noopener,noreferrer');
    };

    const variantSelector = (index, id) => {
        const newProducts = structuredClone(productDetailsData);
        newProducts.attribute[index].selected = id;
        setProductDetailsData(newProducts)
    }

    // The options picked with the tags, as the backend takes them: {"Size": "L"}.
    // Null, with a message, while one is still to be picked.
    const pickedOptions = (product) => {
        const options = {};
        for (const attribute of product?.attribute || []) {
            if (!attribute?.values?.length) continue;
            const value = attribute.values.find(itm => itm?.id === attribute?.selected);
            if (!value) {
                message.warning(`Please choose a ${attribute?.title?.toLowerCase()}.`);
                return null;
            }
            options[attribute.title] = value.title;
        }
        return options;
    };


    const directBuyNow = async (product) => {
        if (!product?.in_stock) {
            message.error("This product is out of stock.");
            return;
        }
        const options = pickedOptions(product);
        if (!options) return;

        const data = {
            inventory_id: product?.inventory?.length ? product?.inventory[0]?.id : 0,
            product_id: product?.id,
            quantity: product?.cart_quantity,
            options,
            user_token: getLocalToken(),
        };

        try {
            setLoading(true);
            const response = await axios.post(API_URL + "cart/buy-now", data);
            if (response?.data?.data?.product_id) {
                fetchCartCount();
                router.push('/easy-checkout')
            }
        } catch (error) {
            message.error(error?.response?.data?.message || "Failed to complete purchase. Please try again.");
            // console.error("API Error:", error);
        } finally {
            setLoading(false);
        }
    };

    const addToCart = async (product) => {
        if (!product?.in_stock) {
            message.error("This product is out of stock.");
            return;
        }
        const options = pickedOptions(product);
        if (!options) return;

        const data = {
            inventory_id: product?.inventory?.length ? product?.inventory[0]?.id : 0,
            product_id: product?.id,
            quantity: product?.cart_quantity,
            options,
            user_token: getLocalToken(),
        };

        try {
            setLoading(true);
            const response = await axios.post(API_URL + "cart/action", data);
            if (response?.data?.data?.product_id) {
                message.success("added in cart");
                fetchCartCount()
            }
        } catch (error) {
            message.error(error?.response?.data?.message || "Could not add the product to your cart. Please try again.");
            // console.error("API Error:", error);
        } finally {
            setLoading(false);
        }
    };

    const truncatedStyle = {
        maxHeight: '3.5em',
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        transition: 'opacity 0.5s ease-out',
        background: 'linear-gradient(to bottom, rgba(255, 255, 255, 1), rgba(255, 255, 255, 0))',
    };


    const expandedStyle = {
        maxHeight: 'none',
        opacity: '1',
        transition: 'opacity 0.5s ease-in',
        background: 'none',
    };

    // Delivery estimate from today, the same one the order tracking page gives.
    const arrival = new Date(Date.now() + DELIVERY_DAYS * 86400000)
        .toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

    // Base delivery charge: inside Dhaka, or the first area of the product's shipping rule.
    const shippingPlaces = productDetailsData?.shipping_rule?.shipping_places;
    const shippingFee = (shippingPlaces?.find(itm => itm?.state === 'M') || shippingPlaces?.[0])?.price;

    // Short descriptions are shown in full; long ones start collapsed behind "Read More".
    const longDescription = productDetailsData?.description?.length > 50;

    // Products without a store (or a store without a number) get no WhatsApp buttons.
    const whatsappLink = productDetailsData?.store?.whatsapp_number
        ? `https://wa.me/${productDetailsData.store.whatsapp_number}?text=${encodeURIComponent(productDetailsData.store.whatsapp_default_msg || '')}`
        : '';

    const toggleDescription = () => {
        setIsExpanded((prev) => !prev);
    };

    const addToWishlist = async (product_id) => {

        setWishlistLoading(true)
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                message.error('You are not logged in. Please log in to add items to your wishlist.');
                return;
            }

            const response = await axios.post(
                `${API_URL}user/wishlist/action`,
                { product_id },
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );

            if (response?.data.status === 200) {
                setWishList((prev) => {
                    const updatedWishlist = prev.includes(product_id)
                        ? prev.filter((id) => id !== product_id)
                        : [...prev, product_id];

                    localStorage.setItem('wishlist', JSON.stringify(updatedWishlist));

                    if (prev.includes(product_id)) {
                        message.info('Product removed from wishlist.');
                    } else {
                        message.success('Product added to wishlist successfully.');
                    }

                    return updatedWishlist;
                });

            }
            else {
                message.error('Failed to add product to wishlist. Please try again.');
            }
        } catch (error) {
            message.error(
                error?.response?.data?.message || 'Something went wrong. Please try again.'
            );
        } finally {
            setWishlistLoading(false)
        }
    };
    

    return (
        <div className='product-details-main-container'>
            <div className='product-details-category-container'>
                <div className='container'>
                    <div style={{ margin: '0 -10px' }}>
                        {
                            productDetailsData?.current_categories?.map(itm => {
                                return (
                                    <Link href={`/products?category=${itm?.slug}`} key={itm?.id}>
                                        {itm?.title}
                                    </Link>
                                )
                            })
                        }
                    </div>
                </div>
            </div>
            <div className='container'>
                <Breadcrumbs title={productDetailsData?.category_data[0]?.title} />
            </div>

            <div className='container product-details-container'>
                <div className="product-cart-info-main-container">
                    <div className='product-details-image-container' style={{ position: 'relative' }}>

                        <Slider {...settings}>
                            {/* <div
                                onMouseMove={(e) => handleMouseMove(e, MEDIA_BASE + productDetailsData?.image)}
                                onMouseLeave={handleMouseLeave}
                            >
                                <img
                                    src={MEDIA_BASE + productDetailsData?.image}
                                    style={{ width: '100%' }}
                                />
                            </div> */}
                            {
                                productDetailsData?.images?.map(itm => {
                                    return (
                                        <div
                                            key={itm?.id}
                                            onMouseMove={(e) => handleMouseMove(e, MEDIA_BASE + itm?.image)}
                                            onMouseLeave={handleMouseLeave}
                                        >
                                            <img
                                                src={MEDIA_BASE + itm?.image}
                                                style={{ width: '100%' }}
                                            />
                                        </div>
                                    )
                                })
                            }

                        </Slider>

                        {zoomData.isZoomed && (
                            <div
                                style={{
                                    width: 'calc(100% + 100px)',
                                    height: '90%',
                                    position: 'absolute',
                                    top: '0',
                                    right: 'calc(-100% - 110px)',
                                    backgroundImage: `url(${zoomData.image})`,
                                    backgroundPosition: zoomData.backgroundPosition,
                                    backgroundSize: '200%',
                                    zIndex: '11111111111'
                                }}
                                className='zoom-1'
                            ></div>
                        )}

                        {
                            cursorPosition?.x && cursorPosition?.y ?
                                <div
                                    style={{
                                        position: 'absolute',
                                        width: '80px',
                                        height: '80px',
                                        borderRadius: '8px',
                                        backgroundColor: 'rgba(0, 0, 0, 0.2)',
                                        pointerEvents: 'none',
                                        top: cursorPosition.y - 40 + 'px',
                                        left: cursorPosition.x - 40 + 'px',
                                        transition: 'none',
                                    }}
                                    className='zoom-2'
                                ></div> : ''
                        }

                    </div>

                    <div className='product-details-info-container'>
                        <div>
                            <h5>{productDetailsData?.title}</h5>
                            <div>
                                <Rating
                                    initialValue={productDetailsData?.rating}
                                    readonly
                                    fillColor='yellow'
                                    size={17}
                                    allowFraction={true}
                                    iconsCount={5}
                                />
                                <span>{productDetailsData?.rating} Reviews</span>
                            </div>
                        </div>
                        <div className='in-stoke-container'>
                            {productDetailsData?.in_stock ? <h5>In Stock</h5> : <h5 style={{ color: 'red' }}>Out Of Stock</h5>}

                            <div>
                                {
                                    productDetailsData?.brand_id ?
                                        <>
                                            <span>Brand</span>
                                            <span>{productDetailsData?.brand?.title}</span>
                                        </> : ''
                                }
                                {
                                    productDetailsData?.attribute?.map((itm, idx) => {
                                        return (
                                            <React.Fragment key={itm?.id}>
                                                <span>{itm?.title}</span>
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        rowGap: '6px'
                                                    }}
                                                >
                                                    {
                                                        itm?.values?.map((itm2) => {
                                                            return (
                                                                <Tag
                                                                    key={itm2?.id}
                                                                    style={{ padding: '4px 15px', cursor: 'pointer', color: itm?.selected === itm2?.id ? 'white' : 'inherit' }}
                                                                    color={itm?.selected === itm2?.id ? '#87d068' : 'default'}
                                                                    onClick={() => variantSelector(idx, itm2?.id)}
                                                                    className='attribute-tag'
                                                                >{itm2?.title}</Tag>
                                                            )
                                                        })
                                                    }
                                                </div>
                                            </React.Fragment>
                                        )
                                    })
                                }
                                <span>Refund & <br /> warranty</span>
                                <span style={{ fontSize: '15px' }}>{productDetailsData?.refundable === 1 ? "refundable" : "Not refundable"} <br />
                                    {productDetailsData?.warranty === 1 ? "Warranty available" : "Warranty not available"} <br />
                                    100% authentic</span>
                            </div>
                        </div>
                        <div
                            className='product-details-overview'
                            dangerouslySetInnerHTML={{ __html: productDetailsData?.overview || '' }}
                        ></div>
                    </div>
                </div>

                <div className='product-details-price-container'>
                    <div>
                        <div className='price'>
                            <span>৳{numberFormat(productDetailsData?.offered)}</span>
                            <strike>৳{numberFormat(productDetailsData?.selling)}</strike>
                        </div>
                        <p>+ ৳{shippingFee} Shipping Fee</p>
                        <div className='details' style={{ cursor: 'pointer' }}>
                            <Popover
                                content={
                                    <div
                                        style={{
                                            display: 'grid',
                                            gridTemplateColumns: '1fr 1fr'
                                        }}
                                    >
                                        <span>Price</span>
                                        <span style={{ textAlign: 'right' }}>৳<b>{productDetailsData?.offered}</b></span>
                                        <span>Shipping Fee</span>
                                        <span style={{ textAlign: 'right' }}>৳<b>{shippingFee}</b></span>
                                        <span style={{ gridColumn: 'span 2', background: '#ddd', height: '1px', margin: '6px 0' }}></span>
                                        <span>Total</span>
                                        <span style={{ textAlign: 'right' }}>৳<b>{Number(+productDetailsData?.offered + +shippingFee).toFixed(2)}</b></span>
                                    </div>
                                }
                                title="Shipping & fee details"
                                trigger="click"
                                placement='bottom'
                            >
                                <span>Details</span>
                                <CaretDownOutlined />
                            </Popover>
                        </div>
                        <div className='quantity'>
                            <span>Quantity</span>
                            <Radio.Group>
                                <Radio.Button onClick={quantityDecrementHandler} value="large">-</Radio.Button>
                                <Radio.Button value="default" style={{ color: 'black' }} disabled>{productDetailsData?.cart_quantity}</Radio.Button>
                                <Radio.Button value="small" onClick={quantityIncrementHandler}>+</Radio.Button>
                            </Radio.Group>
                        </div>
                        <Button
                            onClick={() => addToCart(productDetailsData)}
                            // disabled={!productDetailsData?.in_stock}
                            style={{ padding: '19px 0' }}
                        >Add to cart</Button>
                        <Button
                            type='primary'
                            // disabled={!productDetailsData?.in_stock}
                            onClick={() => directBuyNow(productDetailsData)}
                            loading={loading}
                            style={{ padding: '19px 0', background: 'black' }}
                        >Buy Now</Button>
                        {
                            whatsappLink ?
                                <Button
                                    type="primary"
                                    onClick={() => window.open(whatsappLink, '_blank')}
                                    style={{ padding: '19px 0', background: 'black' }}
                                    icon={<WhatsAppOutlined style={{ color: '#29A61A' }} />}
                                >
                                    WhatsApp Us
                                </Button>
                                : ''
                        }
                    </div>
                    <div>
                        <div className='payment'>
                            <Popover
                                content={
                                    <div style={{ width: '300px' }}>
                                        <p>
                                            Secure transaction We work hard to protect your security and privacy. Our payment security system encrypts your information during transmission. We don’t share your credit card details with third-party sellers.
                                        </p>
                                    </div>
                                }
                                title="Shipping & fee details"
                                trigger="click"
                                placement='bottom'
                            >
                                <LockOutlined style={{ marginRight: '6px' }} />
                                <span>Secure transaction</span>
                            </Popover>
                        </div>
                        <p>Estimated arrival : <b>{arrival}</b></p>
                        <Button
                            loading={wishlistLoading}
                            onClick={() => addToWishlist(productDetailsData?.id)}
                        >
                            {typeof window !== 'undefined' &&
                                wishList?.length && wishList?.includes(productDetailsData?.id)
                                ? 'Remove from wishlist'
                                : 'Add to wishlist'}
                        </Button>

                        <div
                                                className='product-details-overview2'
                                                dangerouslySetInnerHTML={{ __html: productDetailsData?.overview || '' }}
                                            ></div>

                        <div className="share">
                            <span>Share:</span>
                            <div>
                                <FacebookFilled
                                    onClick={() => handleShare('facebook')}
                                    style={{ cursor: 'pointer' }}
                                />
                                <TwitterCircleFilled
                                    onClick={() => handleShare('twitter')}
                                    style={{ cursor: 'pointer' }}
                                />
                                <PinterestFilled
                                    onClick={() => handleShare('pinterest')}
                                    style={{ cursor: 'pointer' }}
                                />
                            </div>
                        </div>

                        {
                            productDetailsData?.store ?
                                <div className='vendor'>
                                    <p>{productDetailsData?.store?.name}</p>
                                    <div>
                                        <div>
                                            <span>Member since</span>
                                            <span><b>{formatDate(productDetailsData?.store?.created_at)}</b></span>
                                        </div>
                                        <Button
                                            onClick={() => router.push(`/shop/details?slug=${productDetailsData?.store?.slug}`)}
                                        >Visit Store</Button>
                                    </div>
                                </div>
                                : ''
                        }
                    </div>
                </div>

                {/* <div className='product-details-read-more-container'>
                    <span>360 Degree Rotating Makeup Organizer: Perfectly organize and store your cosmetics and accessories. Easy access to all your makeup products. It is a perfect gift for your friends, family, and any makeup lover. Adjustable Layers: Allow you to adjust the height of the tray to fit different types of cosmetics and containers. Large capacity: the top compartment is good for nail clippers and brushes. Interlayer Skin Care Bottles, Perfume Bottle, Washes. The thick, durable trays are strong enough to support heavy products. Easy to assemble and wash: easy to install. The PS material is washable and.</span>
                    <span>Read more</span>
                </div> */}
                {/* <div className='product-details-description'
                    dangerouslySetInnerHTML={{ __html: productDetailsData?.description || '' }}
                ></div> */}

                {
                    productDetailsData?.description ?
                        <div>
                            <div
                                className="product-details-description"
                                style={isExpanded || !longDescription ? expandedStyle : truncatedStyle}
                                dangerouslySetInnerHTML={{ __html: productDetailsData?.description || '' }}
                            ></div>

                            {
                                longDescription ?
                                    <p
                                        onClick={toggleDescription}
                                        style={{
                                            marginTop: '15px',
                                            fontSize: '14px',
                                            color: "#1111111",
                                            cursor: 'pointer'
                                        }}>{isExpanded ? 'Show Less' : 'Read More'}</p>
                                    : ''
                            }
                        </div>
                        : ''
                }

            </div>
            <div
                className='container'
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    rowGap: '18px',
                    marginTop: '25px'
                }}
            >
                <SuggestedProducts
                    // data={suggestionProducts?.data?.suggestion_1?.data}
                    data={[...suggestionProducts?.data?.suggestion_1?.data, ...suggestionProducts?.data?.suggestion_2?.data]}
                    title={"Recommended for you"}
                // currentPage={suggestionProducts?.data?.suggestion_1?.current_page}
                // lastPage={suggestionProducts?.data?.suggestion_1?.last_page}
                />
                <SuggestedProducts
                    data={[...suggestionProducts?.data?.suggestion_2?.data, ...suggestionProducts?.data?.suggestion_1?.data]}
                    // data={suggestionProducts?.data?.suggestion_2?.data}
                    title={"People who viewed this item also viewed"}
                // currentPage={suggestionProducts?.data?.suggestion_2?.current_page}
                // lastPage={suggestionProducts?.data?.suggestion_2?.last_page}
                />
            </div>
            {
                whatsappLink ?
                    <a className='whatsapp-icon' href={whatsappLink}>
                        <img src='/icon/whatsapp.svg' />
                    </a> : ''
            }
        </div>
    );
};

export default ProductItemDetails;