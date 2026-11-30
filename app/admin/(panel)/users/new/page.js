import { UserEdit } from '@/components/Admin/screens/Users';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="users.create"><UserEdit mode="new" /></RequirePerm>;
}
