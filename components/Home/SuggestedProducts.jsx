'use client';

import Link from 'next/link';
import React from 'react';
import ProductCard from '../common/ProductCard';
import Slider from 'react-slick';

const SuggestedProducts = ({ data = [], title = '', showAllLink, currentPage = 0, lastPage = 0 }) => {
  // Dynamic `slidesToShow` based on data length
  const slidesToShow = Math.min(6, data.length); // Show up to 6 slides or the length of the data
  const slidesToScroll = slidesToShow; // Set slidesToScroll equal to slidesToShow

  function NextArrow(props) {
    const { className, onClick } = props;
    return (
      <button onClick={onClick} className={`${className} hero-next-icon`}>
        <i className="icon icon-right"></i>
      </button>
    );
  }

  function PrevArrow(props) {
    const { className, onClick } = props;
    return (
      <button onClick={onClick} className={`${className} hero-next-icon`}>
        <i className="icon icon-left"></i>
      </button>
    );
  }

  const settings = {
    dots: false,
    infinite: data.length > slidesToShow, // Infinite scrolling only if more items than visible slides
    speed: 900,
    slidesToShow,
    slidesToScroll,
    nextArrow: <NextArrow />,
    prevArrow: <PrevArrow />,
    responsive: [
      {
        breakpoint: 1200,
        settings: {
          slidesToShow: Math.min(5, data.length),
          slidesToScroll: Math.min(5, data.length),
          infinite: data.length > 5,
          dots: true,
        },
      },
      {
        breakpoint: 992,
        settings: {
          slidesToShow: Math.min(4, data.length),
          slidesToScroll: Math.min(4, data.length),
          infinite: data.length > 4,
          dots: true,
        },
      },
      {
        breakpoint: 768,
        settings: {
          slidesToShow: Math.min(3, data.length),
          slidesToScroll: Math.min(3, data.length),
          infinite: data.length > 3,
          dots: true,
        },
      },
      {
        breakpoint: 576,
        settings: {
          slidesToShow: Math.min(2, data.length),
          slidesToScroll: Math.min(2, data.length),
          infinite: data.length > 2,
          dots: true,
        },
      },
    ],
  };

  return (
    <div className="products-slider-container" style={{ background: 'white !important' }}>
      <div className="section-title">
        <h5 style={{ color: 'black' }}>{title}</h5>
        {showAllLink ? <Link href={showAllLink}>Show all</Link> : ''}
        {currentPage && lastPage ? <p>Page {currentPage} of {lastPage}</p> : ''}
      </div>
      <div>
        <Slider {...settings}>
          {data.map((itm) => (
            <ProductCard key={itm?.id} data={itm} isBlackBg={false} />
          ))}
        </Slider>
      </div>
    </div>
  );
};

export default SuggestedProducts;
