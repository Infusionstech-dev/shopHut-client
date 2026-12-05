'use client';

import { MEDIA_BASE } from '@/constant/apiEndpoint';
import { calculateDiscount, hasDiscount } from '@/utils/helper';
import Link from 'next/link';
import React, { useState } from 'react';

const TopSellingProducts = ({ data }) => {

    const [isFullyLoad, setIsFullyLoad] = useState(false);

    return (
        <div className='top-selling-product-container'>
            <div className='section-title'>
                <h5>Top Selling products</h5>
                {/* The collection's own id, as the other two sections link: ids are strings, not Django's 1, 2, 3. */}
                <Link href={data?.id ? `/products?collections=${data.id}` : '/products'}>Show all</Link>
            </div>
            <div>
                {
                    data?.productCollections?.map(itm => {
                        return (
                            <Link key={itm?.id} href={`/products/details?product_id=${itm?.id}`}>
                            <div>
                                <img 
                                src={isFullyLoad ? MEDIA_BASE+itm?.image : "https://www.mariposakids.co.nz/wp-content/uploads/2014/08/image-placeholder2.jpg"}
                                 alt=""
                                 onLoad={()=> setIsFullyLoad(true)}
                                  />
                                <div>
                                    <h5 
                                    className='product-title'
                                    style={{
                                        textAlign: 'left'
                                    }}
                                    >{itm?.title}</h5>

                                    <div>
                                        {hasDiscount(itm?.selling, itm?.offered) && <strike className='strike'>৳{itm?.selling}</strike>}
                                        <span className='product-price'>৳{ itm?.offered}</span>
                                        {hasDiscount(itm?.selling, itm?.offered) && <span className='product-custom-badge'>{calculateDiscount(itm?.selling, itm?.offered)}%</span>}
                                    </div>
                                </div>
                            </div>
                            </Link>
                        )
                    })
                }
            </div>
        </div>
    );
};

export default TopSellingProducts;