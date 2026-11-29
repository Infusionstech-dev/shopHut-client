import Products from '@/components/Products/Products';
import React from 'react';

const page = () => {
    return <Products/>;
};

export default page;






// import ProductDetails from '@/components/utils/ProductDetails';
// import { API_URL } from '@/constant/apiEndpoint';
// import React from 'react';

// async function getCategoriesData() {
//     const res = await fetch(API_URL + 'categories');
//     if (!res.ok) {
//         throw new Error("Failed to fetch data");
//     }
//     return res.json();
// }

// async function getBrandsData() {
//     const res = await fetch(API_URL + 'brands');
//     if (!res.ok) {
//         throw new Error("Failed to fetch data");
//     }
//     return res.json();
// }

// // async function getAllProducts() {
// //     const res = await fetch(API_URL + 'home');
// //     if (!res.ok) {
// //         throw new Error("Failed to fetch data");
// //     }
// //     return res.json();
// // }

// const page = async () => {

//     const categories = await getCategoriesData();
//     const brands = await getBrandsData();
//     // const allProducts = await getAllProducts();

//     return (
//         <ProductDetails 
//         categories={categories}
//         brands={brands}
//         // allProducts={allProducts}
//         />
//     );
// };

// export default page;