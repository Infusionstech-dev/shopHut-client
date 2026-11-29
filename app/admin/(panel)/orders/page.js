import Orders from '@/components/Admin/screens/Orders';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="orders.view_order"><Orders /></RequirePerm>;
}
