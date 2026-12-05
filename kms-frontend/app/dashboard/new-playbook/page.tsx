import { redirect } from 'next/navigation';
import { getUserContext } from '@/lib/auth';

export default async function NewPlaybookPage() {
  const user = await getUserContext();
  if (!user) redirect('/login');

  if (user.activeCompany) {
    redirect(`/dashboard/c/${user.activeCompany.id}/ramp`);
  }

  redirect('/dashboard');
}
