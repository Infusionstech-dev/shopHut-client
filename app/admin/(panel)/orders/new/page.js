import OrderNew from '@/components/Admin/screens/OrderNew';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="orders.add_order"><OrderNew /></RequirePerm>;
}
