'use client';

import { MEDIA_BASE } from '@/constant/apiEndpoint';
import Link from 'next/link';
import React, { useRef, useState } from 'react';
import Slider from 'react-slick';

const FeatureBrands = ({ data, banner }) => {
    let sliderRef = useRef(null);
    const [isFullyLoad, setIsFullyLoad] = useState(false);

    function NextArrow(props) {
        const { className, style, onClick } = props;
        return (
            <button
                onClick={onClick}
                className={`${className} hero-next-icon`}
            >
                <i className='icon icon-right'></i>
            </button>
        );
    }
    
    function PrevArrow(props) {
        const { className, style, onClick } = props;
        return (
            <button
                onClick={onClick}
                className={`${className} hero-next-icon`}
            >
                <i className='icon icon-left'></i>
            </button>
        );
    }
    
    const settings = {
        centerMode: false,
        infinite: false,
        slidesToShow: 3,
        slidesToScroll: 1,
        speed: 500,
        rows: 2,
        nextArrow: <NextArrow />,
        prevArrow: <PrevArrow />,
    };
    

    const next = () => {
        sliderRef.slickNext();
    };
    const previous = () => {
        sliderRef.slickPrev();
    };

    return (
        <div className='feature-brands-container'>
            <div>
                <div className='brands-title'>
                    <h5>Featured Brands</h5>
                    <div>
                    <span onClick={previous}>
                            <i className='icon icon-left'></i>
                        </span>
                        <span onClick={next}>
                            <i className='icon icon-right'></i>
                        </span>
                    </div>
                    <span>
                        <Link 
                        href={'/brands'}
                        style={{
                            textDecoration: 'none',
                            color: "grey"
                        }}
                        >Show all</Link>
                    </span>
                </div>
                <div className='brands-items-container'>
                <Slider 
                {...settings}
                ref={slider => {
                    sliderRef = slider;
                  }}
                >
                    {
                        data?.map(itm => (
<Link key={itm?.id} href={`/products?brand=${itm?.id}`} style={{ textDecoration: 'none', color: 'black' }}>
<div className='feature-brand-card'>
                                {/* <img src={isFullyLoad ?
                                 MEDIA_BASE+itm?.image :
                                 "https://www.mariposakids.co.nz/wp-content/uploads/2014/08/image-placeholder2.jpg"
                                } 
                                alt="" 
                                style={{ objectFit: 'cover' }}
                                onLoad={()=> setIsFullyLoad(true)}
                                 /> */}
                                <img src={MEDIA_BASE+itm?.image}
                                alt="" 
                                style={{ objectFit: 'cover' }}
                                 />
                                <span>{itm?.title}</span>
                            </div>
</Link>
                        ))
                    }
                </Slider>
                </div>
            </div>
            <div>
                <img src={MEDIA_BASE+banner?.image} alt="" />
            </div>
        </div>
    );
};

export default FeatureBrands;