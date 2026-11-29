import OrderEdit from '@/components/Admin/screens/OrderEdit';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="orders.view_order"><OrderEdit /></RequirePerm>;
}
