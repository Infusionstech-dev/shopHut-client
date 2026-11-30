import Settings from '@/components/Admin/screens/Settings';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="settings.view"><Settings /></RequirePerm>;
}
