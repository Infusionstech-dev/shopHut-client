import React from 'react';

const NoProduct = ({ text = "No product found." }) => {
    return (
        <div className='no-product-found-container'>
            <p>{text}</p>
        </div>
    );
};

export default NoProduct;