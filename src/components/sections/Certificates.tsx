import { useMemo, useState } from 'react'
import { Download, Eye, FileText, Search } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { publicUrl } from '../../lib/storage'
import type { Certificate } from '../../lib/types'
import { formatDate } from '../../lib/validators'
import { Button, LinkButton } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { EmptyState, Skeleton } from '../ui/Feedback'
import { Reveal } from '../ui/Reveal'
import { SectionShell } from './SectionShell'

export function certDownloadUrl(c: Certificate) {
  const ext = c.file_type === 'pdf' ? 'pdf' : c.file_path.split('.').pop() || 'jpg'
  const safe = c.title.replace(/[^A-Za-z0-9 _-]/g, '').trim().replace(/\s+/g, '-') || 'certificate'
  return publicUrl('certificates', c.file_path, `${safe}.${ext}`)
}

export function CertThumb({ c, className = '' }: { c: Certificate; className?: string }) {
  const src = c.thumbnail_url || (c.file_type === 'image' ? c.file_url : null)
  if (src) return <img src={src} alt={`${c.title} certificate`} loading="lazy" decoding="async" width={600} height={400} className={`h-full w-full object-cover ${className}`} />
  return (
    <div className="grid h-full w-full place-items-center bg-gradient-to-br from-violet/15 to-cyan/15 text-muted" role="img" aria-label={`${c.title} (PDF)`}>
      <FileText className="h-10 w-10" aria-hidden />
    </div>
  )
}

export function CertPreview({ c }: { c: Certificate }) {
  return c.file_type === 'pdf' ? (
    <iframe src={`${c.file_url}#toolbar=1`} title={`${c.title} PDF`} className="h-[65vh] w-full rounded-lg border border-line bg-white" />
  ) : (
    <img src={c.file_url} alt={`${c.title} certificate`} className="mx-auto max-h-[65vh] rounded-lg border border-line object-contain" />
  )
}

export function Certificates() {
  const { certificates, loading } = usePortfolio()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [open, setOpen] = useState<Certificate | null>(null)

  const cats = useMemo(() => ['All', ...Array.from(new Set(certificates.map((c) => c.category)))], [certificates])
  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return certificates.filter((c) => (cat === 'All' || c.category === cat) && (!t || [c.title, c.issuer, c.description].some((s) => s.toLowerCase().includes(t))))
  }, [certificates, q, cat])

  return (
    <SectionShell id="certificates" title="Certificates" intro="Courses and credentials, with the original files to view or download.">
      {!loading && certificates.length === 0 ? (
        <EmptyState title="No certificates published yet" hint="Certificates appear here once they are uploaded in the admin dashboard." />
      ) : (
        <>
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
              {cats.map((c) => (
                <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c} className={`rounded-full border px-3.5 py-1.5 text-[13px] transition ${cat === c ? 'border-fg bg-fg text-bg' : 'border-line text-muted hover:text-fg'}`}>
                  {c}
                </button>
              ))}
            </div>
            <div className="relative sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Search certificates" aria-label="Search certificates" className="field pl-10" />
            </div>
          </div>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-72" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <EmptyState title="No certificates match your search" hint="Try a different keyword or category." action={<Button variant="ghost" small onClick={() => { setQ(''); setCat('All') }}>Clear filters</Button>} />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((c, i) => (
                <Reveal key={c.id} delay={(i % 3) * 0.06}>
                  <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-fg/30">
                    <div className="aspect-[3/2] overflow-hidden border-b border-line">
                      <CertThumb c={c} className="transition-transform duration-500 group-hover:scale-[1.03]" />
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <span className="chip mb-3 self-start">{c.category}</span>
                      <h3 className="font-sans text-base font-semibold leading-snug tracking-normal">{c.title}</h3>
                      <p className="mt-1 text-sm text-muted">
                        {c.issuer}
                        {c.issue_date && <> · {formatDate(c.issue_date)}</>}
                      </p>
                      {c.description && <p className="mt-3 line-clamp-3 text-sm text-muted">{c.description}</p>}
                      <div className="mt-auto flex gap-2 pt-5">
                        <Button small onClick={() => setOpen(c)} icon={<Eye className="h-3.5 w-3.5" />}>
                          View certificate
                        </Button>
                        <LinkButton small variant="ghost" href={certDownloadUrl(c)} aria-label={`Download ${c.title}`} icon={<Download className="h-3.5 w-3.5" />}>
                          Download
                        </LinkButton>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}
        </>
      )}

      <Dialog open={!!open} title={open?.title ?? ''} onClose={() => setOpen(null)} wide>
        {open && (
          <>
            <CertPreview c={open} />
            <div className="mt-4 flex justify-end">
              <LinkButton small href={certDownloadUrl(open)} icon={<Download className="h-3.5 w-3.5" />}>
                Download
              </LinkButton>
            </div>
          </>
        )}
      </Dialog>
    </SectionShell>
  )
}
