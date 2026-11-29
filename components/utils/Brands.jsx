'use client';

import Layout from '@/components/common/Layout';
import { API_URL, MEDIA_BASE } from '@/constant/apiEndpoint';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Loading from '@/app/loading';
import ErrorPage from '@/app/error';

const Brands = () => {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchBrands = async () => {
      try {
        const response = await axios.get(API_URL + 'brands');
        setBrands(response.data?.data?.data || []);
      } catch (err) {
        setError('Failed to fetch brands.');
      } finally {
        setLoading(false);
      }
    };

    fetchBrands();
  }, []);

  if (loading) {
    return <Loading/>;
  }

  if (error) {
    return <ErrorPage/>;
  }

  return (
    <Layout>
      <main className='container category-container'>
        {brands.map((brand) => (
          <Link href={`/products?brand=${brand?.id}`} key={brand?.id}>
            <img src={MEDIA_BASE + brand?.image} alt={brand?.title} />
            <h5 className='product-title'>{brand?.title}</h5>
          </Link>
        ))}
      </main>
    </Layout>
  );
};

export default Brands;
