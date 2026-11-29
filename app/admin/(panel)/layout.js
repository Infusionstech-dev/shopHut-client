import { Suspense } from 'react';
import AdminShell from '@/components/Admin/AdminShell';

// Every screen except the login: the admin bar, the menu and the login check.
export default function PanelLayout({ children }) {
    return (
        <Suspense>
            <AdminShell>{children}</AdminShell>
        </Suspense>
    );
}
