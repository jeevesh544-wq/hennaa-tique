import { prisma } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { AdminTitle } from "@/components/admin/ui";
import { ActionForm, Submit } from "@/components/admin/kit";
import { markMessage } from "../../actions";
import { Badge } from "@/components/ui";

export const metadata = { title: "Messages" };

export default async function MessagesPage() {
  await requireAdminPage("MANAGER");
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div>
      <AdminTitle title="Contact messages" subtitle="Messages sent through the Contact Us page." />
      <div className="space-y-3">
        {messages.map((m) => (
          <div key={m.id} className={`rounded-2xl border bg-white p-4 ${m.isRead ? "border-brown/10" : "border-gold"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium text-brown">{m.subject} {!m.isRead && <Badge>New</Badge>}</p>
              <span className="text-xs text-charcoal-400">{formatDate(m.createdAt, true)}</span>
            </div>
            <p className="text-xs text-charcoal-400">
              {m.name} · <a href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject)}`} className="text-brown underline">{m.email}</a>
              {m.phone ? ` · ${m.phone}` : ""}
            </p>
            <p className="mt-2 whitespace-pre-line text-sm">{m.message}</p>
            <div className="mt-3 flex gap-2">
              {!m.isRead && (
                <ActionForm action={markMessage}>
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="op" value="read" />
                  <Submit variant="outline" className="py-1 text-xs">Mark as read</Submit>
                </ActionForm>
              )}
              <ActionForm action={markMessage} confirm="Delete this message?">
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="op" value="delete" />
                <Submit variant="ghost" className="py-1 text-xs text-red-600">Delete</Submit>
              </ActionForm>
            </div>
          </div>
        ))}
        {messages.length === 0 && <p className="text-sm text-charcoal-400">No messages yet.</p>}
      </div>
    </div>
  );
}
