import { useState } from 'react'
import { Mail, MailOpen, Reply, Trash2 } from 'lucide-react'
import { useToast } from '../../context/ToastContext'
import { errMsg, useRows } from '../../hooks/useRows'
import { supabase } from '../../lib/supabase'
import type { ContactMessage } from '../../lib/types'
import { Card, PageHeader } from '../../components/admin/parts'
import { Button, LinkButton } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/Dialog'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback'

export default function AdminMessages() {
  const { rows, loading, error, reload } = useRows<ContactMessage>('contact_messages', { column: 'created_at', ascending: false })
  const toast = useToast()
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [selId, setSelId] = useState<string | null>(null)
  const [del, setDel] = useState<ContactMessage | null>(null)
  const [busy, setBusy] = useState(false)

  const list = rows.filter((m) => filter === 'all' || !m.is_read)
  const sel = rows.find((m) => m.id === selId) ?? null

  const setRead = async (m: ContactMessage, is_read: boolean) => {
    const { error } = await supabase.from('contact_messages').update({ is_read }).eq('id', m.id)
    if (error) return toast.error(errMsg(error))
    await reload()
  }
  const select = (m: ContactMessage) => { setSelId(m.id); if (!m.is_read) void setRead(m, true) }

  const remove = async () => {
    if (!del) return
    setBusy(true)
    const { error } = await supabase.from('contact_messages').delete().eq('id', del.id)
    setBusy(false)
    if (error) return toast.error(errMsg(error))
    toast.success('Message deleted.')
    if (selId === del.id) setSelId(null)
    setDel(null); await reload()
  }

  const unread = rows.filter((r) => !r.is_read).length

  return (
    <>
      <PageHeader title="Contact messages" description={`${rows.length} total, ${unread} unread. Messages are private and visible only to you.`} />
      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : loading ? <Skeleton className="h-64" /> : rows.length === 0 ? (
        <EmptyState title="No messages yet" hint="Messages sent through the contact form appear here." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[20rem_1fr]">
          <Card className="overflow-hidden">
            <div className="flex gap-1 border-b border-line p-2" role="group" aria-label="Filter messages">
              {(['all', 'unread'] as const).map((k) => (
                <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k} className={`flex-1 rounded-md py-1.5 text-sm capitalize ${filter === k ? 'bg-fg/10' : 'text-muted hover:text-fg'}`}>{k}</button>
              ))}
            </div>
            {list.length === 0 ? <p className="p-6 text-center text-sm text-muted">No unread messages.</p> : (
              <ul className="max-h-[32rem] divide-y divide-line overflow-y-auto">
                {list.map((m) => (
                  <li key={m.id}>
                    <button onClick={() => select(m)} aria-current={selId === m.id} className={`block w-full px-4 py-3 text-left transition hover:bg-fg/5 ${selId === m.id ? 'bg-fg/[0.07]' : ''}`}>
                      <div className="flex items-center gap-2">
                        {!m.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-cyan" aria-label="Unread" />}
                        <span className={`truncate text-sm ${m.is_read ? '' : 'font-semibold'}`}>{m.name}</span>
                        <span className="ml-auto shrink-0 text-[11px] text-muted">{new Date(m.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted">{m.subject}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="min-h-64 p-6">
            {!sel ? <p className="grid h-full place-items-center text-sm text-muted">Select a message to read it.</p> : (
              <article>
                <h2 className="font-sans text-xl font-semibold tracking-normal">{sel.subject}</h2>
                <dl className="mt-3 grid gap-1 text-sm">
                  <div className="flex gap-2"><dt className="w-14 text-muted">From</dt><dd>{sel.name}</dd></div>
                  <div className="flex gap-2"><dt className="w-14 text-muted">Email</dt><dd className="break-all">{sel.email}</dd></div>
                  <div className="flex gap-2"><dt className="w-14 text-muted">Sent</dt><dd>{new Date(sel.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</dd></div>
                </dl>
                <p className="mt-5 whitespace-pre-wrap break-words border-t border-line pt-5 text-[15px] leading-relaxed">{sel.message}</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  <LinkButton small href={`mailto:${sel.email}?subject=${encodeURIComponent('Re: ' + sel.subject)}`} icon={<Reply className="h-3.5 w-3.5" />}>Reply</LinkButton>
                  <Button small variant="ghost" onClick={() => void setRead(sel, !sel.is_read)} icon={sel.is_read ? <Mail className="h-3.5 w-3.5" /> : <MailOpen className="h-3.5 w-3.5" />}>Mark as {sel.is_read ? 'unread' : 'read'}</Button>
                  <Button small variant="danger" onClick={() => setDel(sel)} icon={<Trash2 className="h-3.5 w-3.5" />}>Delete</Button>
                </div>
              </article>
            )}
          </Card>
        </div>
      )}
      <ConfirmDialog open={!!del} title="Delete message?" message={`The message from ${del?.name} will be permanently deleted.`} loading={busy} onConfirm={() => void remove()} onCancel={() => setDel(null)} />
    </>
  )
}
