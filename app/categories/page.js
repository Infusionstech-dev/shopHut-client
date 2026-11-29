import Categories from "@/components/utils/Categories";

const page = async () => {

    return <Categories/>;
};

export default page;





// import Layout from '@/components/common/Layout';
// import { API_URL, MEDIA_BASE } from '@/constant/apiEndpoint';
// import Link from 'next/link';
// import React from 'react';

// async function getData() {
//     const res = await fetch(API_URL + 'categories');
//     if (!res.ok) {
//         throw new Error("Failed to fetch data");
//     }
//     return res.json();
// }

// const page = async () => {

//     const data = await getData();

//     return (
//         <Layout>
//             <main className='container category-container'>
//                 {
//                     data?.data?.data?.map(itm => {
//                         return (
//                             <Link href={`/products?category=${itm?.slug}`} key={itm?.id}>
//                                 <img
//                                     src={MEDIA_BASE + itm?.image}
//                                 />
//                                 <h5 className='product-title'>{itm?.title}</h5>
//                             </Link>
//                         )
//                     })
//                 }
//             </main>
//         </Layout>
//     );
// };

// export default page;