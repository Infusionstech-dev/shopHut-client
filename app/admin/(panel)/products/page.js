import Products from '@/components/Admin/screens/Products';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="products.view"><Products /></RequirePerm>;
}
