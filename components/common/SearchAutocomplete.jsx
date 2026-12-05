'use client';

import { AutoComplete, Input, Spin, Tag } from 'antd';
import React, { useState, useRef } from 'react';
import axios from 'axios';
import { API_URL, MEDIA_BASE, NAME } from '@/constant/apiEndpoint';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { calculateDiscount, hasDiscount } from '@/utils/helper';

const SearchAutocomplete = () => {
    const router = useRouter();
    const [options, setOptions] = useState([]);
    const [suggested, setSuggested] = useState([]);
    const [category, setCategory] = useState([]);
    const [product, setProduct] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchValue, setSearchValue] = useState('');
    // Closed once Enter or Search opens the results page; typing opens it again.
    const [open, setOpen] = useState(false);
    const debounceTimeout = useRef(null);

    const handleSearch = (value) => {
        setSearchValue(value); // Track current search value
        setOpen(true);

        if (debounceTimeout.current) {
            clearTimeout(debounceTimeout.current);
        }

        debounceTimeout.current = setTimeout(async () => {
            if (!value) {
                setOptions([]);
                setSuggested([]);
                setCategory([]);
                setProduct([]);
                return;
            }

            setLoading(true);
            try {
                const response = await axios.get(`${API_URL}search?q=${encodeURIComponent(value)}`);
                const results = response.data;
                const { category, product, suggested } = results?.data;

                setCategory(category || []);
                setProduct(product || []);
                setSuggested(suggested || []);

                const formattedOptions = product.map((item) => ({
                    value: item.id,
                    label: item.name,
                }));

                setOptions(formattedOptions);
            } catch (error) {
                // console.error('Error fetching search results:', error);
            } finally {
                setLoading(false);
            }
        }, 300);
    };

    // Enter or the Search button: every product matching the text (GET all?q=), not just the
    // dropdown's suggestions.
    const goToResults = (value) => {
        const text = (value ?? searchValue ?? '').trim();
        if (!text) return;
        setOpen(false);
        router.push(`/products?q=${encodeURIComponent(text)}`);
    };

    return (
        <AutoComplete
            // Enter searches for the text typed; it does not pick the first suggestion.
            defaultActiveFirstOption={false}
            open={open}
            onDropdownVisibleChange={setOpen}
            popupMatchSelectWidth="100%"
            style={{
                width: '100%',
            }}
            options={product.length ? options : searchValue?.length ? [{ value: '1', label: '2' }] : []}
            onSearch={handleSearch}
            value={searchValue}
            size="large"
            dropdownRender={() => (
                <div className='navbar-search-dropdown-render'>
                    {searchValue?.length && !product.length && !category.length && !suggested.length ? (
                        <div className='dropdown-not-found-container'>
                            <p>Nothing found for <b>{`"${searchValue}"`}</b></p>
                        </div>
                    ) : (
                        <div className='dropdown-container'>
                            {suggested.length > 0 && (
                                <div className='suggested-search-keyword'>
                                    <h4>Suggested Search Keywords</h4>
                                    <div>
                                        {suggested.map((itm) => (
                                            <Tag 
                                            key={itm?.id}
                                            onClick={()=> handleSearch(itm?.title)}
                                            >{itm?.title}</Tag>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {category.length > 0 && (
                                <div className='dropdown-category-container'>
                                    <h4>Categories</h4>
                                    <div>
                                        {category.map((itm) => (
                                            <Link key={itm?.id} href={`/products?category=${itm?.slug}`}>
                                                <div>
                                                    <img alt="" src={MEDIA_BASE + itm?.image} />
                                                    <span>{itm?.title}</span>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {product.length > 0 && (
                                <div className='dropdown-product-container'>
                                    <h4>Products</h4>
                                    <div className='dropdown-search-product-list'>
                                        {product?.map((itm) => (
                                            <Link key={itm?.id} href={`/products/details?product_id=${itm?.id}`}>
                                                <div>
                                                    <img
                                                        src={MEDIA_BASE + itm?.image}
                                                        alt=""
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
                                                            <span className='product-price'>৳{itm?.offered}</span>
                                                            {hasDiscount(itm?.selling, itm?.offered) && <span className='product-custom-badge'>{calculateDiscount(itm?.selling, itm?.offered)}%</span>}
                                                        </div>
                                                    </div>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        >
            <Input.Search size="large" placeholder={`Search ${NAME}`} enterButton="Search" loading={loading} onSearch={goToResults} />
        </AutoComplete>
    );
};

export default SearchAutocomplete;
