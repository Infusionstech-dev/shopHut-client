import Layout from '@/components/common/Layout';
import NoProduct from '@/components/common/NoProduct';
import { API_URL, USE_MOCK } from '@/constant/apiEndpoint';
import { handleMockRequest } from '@/mock/api';
import React from 'react';

async function getFlashSale() {
    if (USE_MOCK) {
        return handleMockRequest({ method: 'GET', path: 'flash-sale' }).data;
    }
    // This runs at build time (static export), when the API may be offline:
    // fall back to the empty state instead of failing the build.
    try {
        const res = await fetch(API_URL + 'flash-sale');
        return res.ok ? res.json() : { data: [] };
    } catch {
        return { data: [] };
    }
}

const page = async () => {

    const flashData = await getFlashSale();

    
    return (
        <Layout>
            <div
                className='container'
            >
                {
                    flashData?.data?.length ? 
                    <div>
                        Page Under construction
                    </div> :
                    <NoProduct />
                }
            </div>
        </Layout>
    );
};

export default page;