'use client';

import Loading from '@/app/loading';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// Old checkout address: checking out happens on /shipping (after the cart).
const Page = () => {
    const router = useRouter();

    useEffect(() => {
        router.replace('/shipping');
    }, [router]);

    return <Loading />;
};

export default Page;
