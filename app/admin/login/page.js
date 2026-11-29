import { Suspense } from 'react';
import AdminLogin from '@/components/Admin/AdminLogin';

export const metadata = { title: 'Log In ‹ Store Admin' };

export default function AdminLoginPage() {
    return (
        <Suspense>
            <AdminLogin />
        </Suspense>
    );
}
