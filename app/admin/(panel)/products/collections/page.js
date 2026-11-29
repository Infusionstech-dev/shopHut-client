import { Collections } from '@/components/Admin/screens/Taxonomies';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="catalog.view_collection"><Collections /></RequirePerm>;
}
