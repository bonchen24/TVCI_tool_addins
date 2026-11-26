import { redirect } from 'next/navigation';
import { currentServerSession } from '@/auth/server';
import { GUEST_USERNAME } from '@/auth/service';
import EditorWorkspace from '@/components/editor/EditorWorkspace';

export default async function EditorPage() {
  const session = await currentServerSession();
  if (session && !session.termsAccepted) redirect('/consent');
  if (session?.mustChangePassword) redirect('/account');

  if (!session || session.username === GUEST_USERNAME) {
    return <EditorWorkspace user={{ username: GUEST_USERNAME, role: 'user' }} />;
  }

  return <EditorWorkspace user={{ username: session.username, role: session.role }} />;
}
