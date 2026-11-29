import Messages from '@/components/Admin/screens/Messages';
import { RequirePerm } from '@/components/Admin/ui/core';

export default function Page() {
    return <RequirePerm perm="content.view_contactmessage"><Messages /></RequirePerm>;
}
