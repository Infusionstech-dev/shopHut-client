import { SiteIdentity } from '@/components/Admin/screens/Appearance';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="settings.view"><SiteIdentity /></RequirePerm>;
}
