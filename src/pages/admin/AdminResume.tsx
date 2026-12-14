import { useState } from 'react'
import { Download, FileText, Upload } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast } from '../../context/ToastContext'
import { errMsg } from '../../hooks/useRows'
import { publicUrl, removeFile, uploadFile } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import { Card, FileInput, PageHeader } from '../../components/admin/parts'
import { Button, LinkButton } from '../../components/ui/Button'

export default function AdminResume() {
  const { profile, reload } = usePortfolio()
  const toast = useToast()
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (!file || !profile) return
    setBusy(true)
    try {
      const up = await uploadFile('resumes', file)
      const { error } = await supabase.from('profiles').update({ resume_url: up.url, resume_path: up.path, resume_updated_at: new Date().toISOString() }).eq('id', profile.id)
      if (error) {
        await removeFile('resumes', up.path) // do not leave an orphan file behind
        throw error
      }
      await removeFile('resumes', profile.resume_path)
      setFile(null)
      await reload()
      toast.success('Resume updated. The Download resume button now uses this file.')
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Resume" description="Upload a PDF. Every Download resume button on the site switches to the newest file immediately." />
      <Card className="space-y-6 p-6">
        {profile?.resume_url ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-cyan" aria-hidden />
              <div>
                <p className="text-sm font-medium">Current resume</p>
                {profile.resume_updated_at && <p className="text-xs text-muted">Uploaded {new Date(profile.resume_updated_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>}
              </div>
            </div>
            <div className="flex gap-2">
              <LinkButton small variant="ghost" href={profile.resume_url} external>Preview</LinkButton>
              {profile.resume_path && <LinkButton small variant="ghost" href={publicUrl('resumes', profile.resume_path, 'Om-Jasoliya-Resume.pdf')} icon={<Download className="h-3.5 w-3.5" />}>Download</LinkButton>}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">No resume uploaded yet. The Download resume buttons stay hidden until you upload one.</p>
        )}
        {profile?.resume_url && !file && (
          <iframe src={profile.resume_url} title="Current resume preview" className="h-[60vh] w-full rounded-lg border border-line bg-white" />
        )}
        <FileInput bucket="resumes" label="New resume (PDF)" file={file} onChange={setFile} />
        <div className="flex justify-end"><Button onClick={save} loading={busy} disabled={!file || !profile} icon={<Upload className="h-4 w-4" />}>Upload resume</Button></div>
        {!profile && <p className="text-sm text-danger">Save your profile first, then upload a resume.</p>}
      </Card>
    </>
  )
}
