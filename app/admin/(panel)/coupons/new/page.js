import { CouponEdit } from '@/components/Admin/screens/Coupons';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="coupons.create"><CouponEdit isNew /></RequirePerm>;
}
