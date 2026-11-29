import ProductEdit from '@/components/Admin/screens/ProductEdit';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="catalog.add_product"><ProductEdit isNew /></RequirePerm>;
}
