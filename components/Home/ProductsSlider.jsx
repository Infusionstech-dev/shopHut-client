'use client';

import Link from 'next/link';
import React from 'react';
import ProductCard from '../common/ProductCard';
import Slider from 'react-slick';

const ProductsSlider = ({ data, title = '', showAllLink='/products' }) => {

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
        dots: false,
        infinite: true,
        speed: 700,
        slidesToShow: 6,
        slidesToScroll: 1,
        // autoplay: true,
        initialSlide: 0,
        nextArrow: <NextArrow />,
        prevArrow: <PrevArrow />,
        responsive: [
          {
            breakpoint: 1200,
            settings: {
              slidesToShow: 5,
              slidesToScroll: 1,
              infinite: true,
              dots: true
            }
          },
          {
            breakpoint: 992,
            settings: {
              slidesToShow: 4,
              slidesToScroll: 1,
              infinite: true,
              dots: true
            }
          },
          {
            breakpoint: 768,
            settings: {
              slidesToShow: 3,
              slidesToScroll: 1,
              infinite: true,
              dots: true
            }
          },
          {
            breakpoint: 576,
            settings: {
              slidesToShow: 2,
              slidesToScroll: 1,
              initialSlide: 2
            }
          }
        ]
      };

    return (
        <div
            className='products-slider-container'
            style={{
              background: 'black'
            }}
        >
            <div className='section-title'>
                <h5 style={{ color: 'white' }}>{title}</h5>
                <Link href={showAllLink}>Show all</Link>
            </div>
            <div className='product-slider'>
                <Slider {...settings}>
                    {
                        data?.product_collections?.map(itm => (
                            <ProductCard key={itm?.id} data={itm} />
                        ))
                    }
                </Slider>
            </div>
        </div>
    );
};

export default ProductsSlider;