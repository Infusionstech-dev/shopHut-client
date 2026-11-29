'use client';

import { Tabs } from 'antd';
import { useSearchParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import MyProfile from './MyProfile';
import MyAddress from './MyAddress';
import Vouchers from './Vouchers';
import MyOrder from './MyOrder';
import FollowingStores from './FollowingStores';
import MyWishlist from './MyWishlist';
import ComparedList from './ComparedList';

const Profile = () => {
    const searchParams = useSearchParams();
    const router = useRouter();

    const tabQueryParam = searchParams.get('tab');
    const defaultTab = '4';
    const [activeTab, setActiveTab] = useState(tabQueryParam || defaultTab);

    const [tabPosition, setTabPosition] = useState('left');

    useEffect(() => {
        const handleResize = () => {
            setTabPosition(window.innerWidth < 992 ? 'top' : 'left');
        };

        handleResize();

        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
        };
    }, []);

    const handleTabChange = (key) => {
        setActiveTab(key);
        router.replace(`?tab=${key}`);
    };

    const tabItems = [
        {
            key: '1',
            label: "My Profile",
            children: <MyProfile/>
        },
        // {
        //     key: '2',
        //     label: "My Address Book",
        //     children: <MyAddress/>
        // },
        {
            key: '3',
            label: "Vouchers",
            children: <Vouchers/>
        },
        {
            key: '4',
            label: "My Order",
            children: <MyOrder/>
        },
        {
            key: '5',
            label: "Following Stores",
            children: <FollowingStores/>
        },
        {
            key: '6',
            label: "My Wishlist",
            children: <MyWishlist/>
        },
        {
            key: '7',
            label: "Compared List",
            children: <ComparedList/>
        }
    ];

    return (
        <div className='container profile-container'>
            <Tabs
                tabPosition={tabPosition}
                items={tabItems}
                activeKey={activeTab}
                onChange={handleTabChange}
            />
        </div>
    );
};

export default Profile;
