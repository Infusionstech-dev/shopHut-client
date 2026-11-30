import { Customers } from '@/components/Admin/screens/Customers';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="customers.view"><Customers /></RequirePerm>;
}
