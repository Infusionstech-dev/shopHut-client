import { Stores } from '@/components/Admin/screens/Taxonomies';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="catalog.view_store"><Stores /></RequirePerm>;
}
