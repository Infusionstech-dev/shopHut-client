'use client';
import { MEDIA_BASE } from '@/constant/apiEndpoint';
import React from 'react';
import Slider from "react-slick";

const Hero = ({ data }) => {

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
        dots: true,
        infinite: true,
        speed: 1000,
        autoplay: true,
        slidesToShow: 1,
        slidesToScroll: 1,
        nextArrow: <NextArrow />,
        prevArrow: <PrevArrow />
    };


    return (
        <div className='hero-container'>
            <div className='hero-slider'>
                <Slider {...settings}>
                    {
                        data?.main?.map(itm => (
                            <img src={MEDIA_BASE + itm?.image} alt="" key={itm?.id} style={{ width: '100%', height: 'auto', objectFit: 'cover' }} />
                        ))
                    }
                </Slider>
            </div>
            <div className='hero-image-container'>
                <div>
                    <img src={MEDIA_BASE + data?.right_top?.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div>
                    <img src={MEDIA_BASE + data?.right_bottom?.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
            </div>
        </div>
    );
};

export default Hero;




















// 'use client';

// import { MEDIA_BASE } from '@/constant/apiEndpoint';
// import React, { useState } from 'react';
// import Slider from "react-slick";

// const Hero = ({ data }) => {

//     const [isFullyLoad, setIsFullyLoad] = useState(false);
//     const [isFullyLoad2, setIsFullyLoad2] = useState(false);

//     function NextArrow(props) {
//         const { className, style, onClick } = props;
//         return (
//             <button
//                 onClick={onClick}
//                 className={`${className} hero-next-icon`}
//             >
//                 <i className='icon icon-right'></i>
//             </button>
//         );
//     }

//     function PrevArrow(props) {
//         const { className, style, onClick } = props;
//         return (
//             <button
//                 onClick={onClick}
//                 className={`${className} hero-next-icon`}
//             >
//                 <i className='icon icon-left'></i>
//             </button>
//         );
//     }

//     const settings = {
//         dots: true,
//         infinite: true,
//         speed: 500,
//         autoplay: true,
//         slidesToShow: 1,
//         slidesToScroll: 1,
//         nextArrow: <NextArrow />,
//         prevArrow: <PrevArrow />
//     };


//     return (
//         <div className='hero-container'>
//             <div className='hero-slider'>
//                 <Slider {...settings}>
//                     {
//                         data?.main?.map(itm => (
//                             <img src={MEDIA_BASE + itm?.image} alt="" key={itm?.id} style={{ width: '100%', height: 'auto', objectFit: 'cover' }} />
//                         ))
//                     }
//                 </Slider>
//             </div>
//             <div className='hero-image-container'>
//                 <div>
//                     <img
//                      src={isFullyLoad ? MEDIA_BASE + data?.right_top?.image : "https://www.mariposakids.co.nz/wp-content/uploads/2014/08/image-placeholder2.jpg"}
//                       alt=""
//                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
// onLoad={()=> setIsFullyLoad(true)}
//                         />
//                 </div>
//                 <div>
//                     <img 
//                     src={isFullyLoad2 ? MEDIA_BASE + data?.right_bottom?.image : "https://www.mariposakids.co.nz/wp-content/uploads/2014/08/image-placeholder2.jpg"}
//                     onLoad={()=> setIsFullyLoad2(true)}
//                      alt="" 
//                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default Hero;