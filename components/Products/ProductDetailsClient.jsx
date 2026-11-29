'use client';

import React, { useEffect, useState } from 'react';
import ProductItemDetails from '@/components/utils/ProductItemDetails';
import { API_URL } from '@/constant/apiEndpoint';
import axios from 'axios';
import Loading from '@/app/loading';
import ErrorPage from '@/app/error';
import NoProduct from '@/components/common/NoProduct';
import { useSearchParams } from 'next/navigation';

const ProductDetailsClient = () => {
  const searchParams = useSearchParams();
  const id = searchParams.get('product_id');
  const [productDetails, setProductDetails] = useState(null);
  const [suggestionProducts, setSuggestionProducts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Fetch product details and suggestion products concurrently
        const [productResponse, suggestionsResponse] = await Promise.all([
          axios.get(`${API_URL}product/${id}`),
          axios.get(`${API_URL}suggested-products/${id}?page=1`)
        ]);

        setProductDetails(productResponse.data);
        setSuggestionProducts(suggestionsResponse.data);
      } catch (err) {
        // 404: no such product, or the shop has hidden it.
        setError(err?.response?.status === 404 ? 'missing' : 'Error fetching product details. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchData();
    }
  }, [id]);

  if (!id || error === 'missing') {
    return (
      <div className='container'>
        <NoProduct text='This product is not available.' />
      </div>
    );
  }

  if (loading) {
    return <Loading />;
  }

  if (error) {
    return <ErrorPage />;
  }

  return (
    <>
      <ProductItemDetails
        productDetails={productDetails}
        suggestionProducts={suggestionProducts}
      />
    </>
  );
};

export default ProductDetailsClient;
