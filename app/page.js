import Home from "@/components/Home/Home";

// Only the home page gets a canonical URL (set in the root layout, every page would point here).
export const metadata = {
  alternates: { canonical: '/' },
};

const Page = async () => {

  return <Home/>;
};

export default Page;



// was server component

// import React from 'react';
// // import { notFound } from 'next/navigation';
// import Hero from '@/components/Home/Hero';
// import { API_URL, MEDIA_BASE } from '@/constant/apiEndpoint';
// import FeatureBrands from '@/components/Home/FeatureBrands';
// import TopSellingProducts from '@/components/Home/TopSellingProducts';
// import DailyDiscover from '@/components/Home/DailyDiscover';
// import Link from 'next/link';
// import ProductsSlider from '@/components/Home/ProductsSlider';
// import TrendingProductsSlider from '@/components/Home/TrendingProductsSlider';
// import Layout from '@/components/common/Layout';

// async function getData() {
//   const res = await fetch(API_URL + 'home');
//   if (!res.ok) {
//     throw new Error("Failed to fetch data");
//   }
//   return res.json();
// }

// const Page = async () => {

//   const data = await getData();

//   return (
//     <Layout>
//       <main style={{ background: '#E5E4E2', padding: '15px 0 30px 0' }}>
//         <div
//           className='container'
//           style={{
//             display: 'flex',
//             flexDirection: 'column',
//             rowGap: '20px'
//           }}
//         >
//           <Hero data={data?.data?.slider} />
//           <ProductsSlider
//             data={data?.data?.collections[0]}
//             title={data?.data?.collections[0]?.title}
//             showAllLink={`${data?.data?.collections[0]?.slug}?collections=1`}
//           />
//           <TrendingProductsSlider
//             data={data?.data?.collections[1]}
//             title={data?.data?.collections[1]?.title}
//             showAllLink={`${data?.data?.collections[0]?.slug}?collections=2`}
//           />

//           <FeatureBrands data={data?.data?.featured_brands} banner={data?.data?.banners[0]} />
//           <TopSellingProducts data={data?.data?.collections[2]} />
//           <div>
//             <img
//               src={MEDIA_BASE + data?.data?.banners[1]?.image}
//               alt='Banner'
//               style={{
//                 width: '100%',
//                 height: 'auto',
//                 objectFit: 'cover'
//               }}
//               className='radius'
//             />
//           </div>
//           <DailyDiscover data={data?.data?.collections[0]} />
//           <div
//             className='show-more-btn'
//           >
//             <Link href={'/products'}>Show More</Link>
//           </div>
//           <div>
//             <img
//               src={MEDIA_BASE + data?.data?.banners[2]?.image}
//               alt='Banner'
//               style={{
//                 width: '100%',
//                 height: 'auto',
//                 objectFit: 'cover'
//               }}
//               className='radius'
//             />
//           </div>
//         </div>
//       </main>
//     </Layout>
//   );
// };

// export default Page;
