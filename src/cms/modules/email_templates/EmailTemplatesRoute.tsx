import { can } from '@/server/auth/guards';
import { requireCmsPageAccess } from '@/server/auth/page-guards';
import { listEmailTemplatesByWorkspaces } from '@/features/email-templates/server/queries';
import { EmailTemplatesScreen } from './EmailTemplatesScreen';

export async function EmailTemplatesRoute() {
  const principal = await requireCmsPageAccess();
  if (
    !can(principal, 'email_templates', 'view') &&
    !can(principal, 'contents', 'view') &&
    !principal.isAdministrator
  ) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center text-sm font-semibold text-amber-800">
        Bạn không có quyền xem Mẫu email.
      </div>
    );
  }

  const initialData = await listEmailTemplatesByWorkspaces();

  return (
    <EmailTemplatesScreen
      initialData={initialData}
      capabilities={{
        create: can(principal, 'email_templates', 'create') || can(principal, 'contents', 'create') || principal.isAdministrator,
        edit: can(principal, 'email_templates', 'edit') || can(principal, 'contents', 'edit') || principal.isAdministrator,
        delete: can(principal, 'email_templates', 'delete') || can(principal, 'contents', 'delete') || principal.isAdministrator,
      }}
    />
  );
}
