import { Coupons } from '@/components/Admin/screens/Coupons';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="coupons.view"><Coupons /></RequirePerm>;
}
