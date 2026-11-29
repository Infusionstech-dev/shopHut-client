import Products from '@/components/Admin/screens/Products';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="catalog.view_product"><Products /></RequirePerm>;
}
