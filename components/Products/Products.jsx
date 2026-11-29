'use client';

import React, { useEffect, useState } from 'react';
import ProductDetails from '@/components/utils/ProductDetails';
import { API_URL } from '@/constant/apiEndpoint';
import axios from 'axios';
import Loading from '@/app/loading';
import ErrorPage from '@/app/error';

const Products = () => {
  const [categories, setCategories] = useState(null);
  const [brands, setBrands] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch categories
        const categoriesResponse = await axios.get(`${API_URL}categories`);
        setCategories(categoriesResponse.data);

        // Fetch brands
        const brandsResponse = await axios.get(`${API_URL}brands`);
        setBrands(brandsResponse.data);
      } catch (err) {
        setError(err.message || 'Failed to fetch data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <Loading/>;
  }

  if (error) {
    return <ErrorPage/>;
  }

  return (
    <ProductDetails
      categories={categories}
      brands={brands}
    />
  );
};

export default Products;
