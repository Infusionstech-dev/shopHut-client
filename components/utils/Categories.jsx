'use client';

import Layout from '@/components/common/Layout';
import { API_URL, MEDIA_BASE } from '@/constant/apiEndpoint';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Loading from '@/app/loading';
import ErrorPage from '@/app/error';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await axios.get(API_URL + 'categories');
        setCategories(response.data?.data?.data || []);
      } catch (err) {
        setError('Failed to fetch categories.');
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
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
        {categories.map((itm) => (
          <Link href={`/products?category=${itm?.slug}`} key={itm?.id}>
            <img src={MEDIA_BASE + itm?.image} alt={itm?.title} />
            <h5 className='product-title'>{itm?.title}</h5>
          </Link>
        ))}
      </main>
    </Layout>
  );
};

export default Categories;
