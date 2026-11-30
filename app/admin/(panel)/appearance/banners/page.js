import { Banners } from '@/components/Admin/screens/Appearance';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="banners.view"><Banners /></RequirePerm>;
}
