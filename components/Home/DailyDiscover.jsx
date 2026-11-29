'use client';

import React from 'react';
import ProductCard from '../common/ProductCard';

const DailyDiscover = ({ data }) => {
    return (
        <div className='daily-discover-container'>
            <div>
                <h5>Daily Discover</h5>
            </div>
            <div>
                {
                    data?.product_collections?.map(itm => {
                        return (
                            <ProductCard 
                            key={itm?.id} 
                            data={itm}
                            isBorder={true}
                             />
                        )
                    })
                }
            </div>
        </div>
    );
};

export default DailyDiscover;