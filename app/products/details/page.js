// import ErrorPage from '@/app/error';
// import ProductItemDetails from '@/components/utils/ProductItemDetails';
// import { API_URL, FRONTEND_URL, NAME } from '@/constant/apiEndpoint';
// import React from 'react';

// export async function generateMetadata({ params }) {
//     const { id } = params || {};
//     const { data } = await fetchProductDetails(id);
    
//     return {
//         title: `${data?.meta_title}`,
//         // description: data?.meta_description,
//         // authors: [{ name: `${URL_NAME} Team`, url: FRONTEND_URL }],
//         // alternates: {
//         //     canonical: `${FRONTEND_URL}/products/${product?.slug}`
//         // },
//         keywords: [],
//         applicationName: NAME,
//         generator: NAME,
//         metadataBase: new URL(FRONTEND_URL),
//         // openGraph: {
//         //     title: `${movie?.name} - ${URL_NAME}`,
//         //     description: movie?.description,
//         //     url: FRONTEND_URL,
//         //     siteName: NAME,
//         //     images: [
//         //         {
//         //             url: '/image/og.png',
//         //             width: 1200,
//         //             height: 630,
//         //         },
//         //     ],
//         //     locale: 'en_US',
//         //     type: 'website',
//         // },
//         // twitter: {
//         //     card: "summary_large_image",
//         //     title: ``,
//         //     description: "",
//         //     images: ["/image/og.png"]
//         // }
//     }
// }

// // Fetch product details by ID
// async function fetchProductDetails(id) {
//     try {
//         const res = await fetch(`${API_URL}product/${id}`, { cache: 'no-store' });
//         if (!res.ok) throw new Error('Failed to fetch product details');
//         return await res.json();
//     } catch (error) {
//         // console.error('Error fetching product details:', error);
//         return null;
//     }
// }

// async function fetchSuggestionProduct(id) {
//     try {
//         const res = await fetch(`${API_URL}suggested-products/${id}?page=1`, { cache: 'no-store' });
//         if (!res.ok) throw new Error('Failed to fetch product details');
//         return await res.json();
//     } catch (error) {
//         // console.error('Error fetching product details:', error);
//         return null;
//     }
// }

// const ProductPage = async ({ params }) => {
//     const { id } = params || {};

//     const [productDetails, suggestionProducts] = await Promise.all([
//         fetchProductDetails(id),
//         fetchSuggestionProduct(id)
//     ]);

//     if (!productDetails) {
//         return <ErrorPage/>;
//     }

//     return (
//         <ProductItemDetails
//             productDetails={productDetails}
//             suggestionProducts={suggestionProducts}
//         />
//     );
// };

// export default ProductPage;











import ProductDetailsClient from "@/components/Products/ProductDetailsClient";

const ProductPage = async () => {
    
    return <ProductDetailsClient />;
};

export default ProductPage;