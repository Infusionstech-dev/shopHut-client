import Analytics from '@/components/Admin/screens/Analytics';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="orders.view_order"><Analytics /></RequirePerm>;
}
