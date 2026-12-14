import { supabase } from './supabase'

export type Bucket = 'profile-images' | 'project-images' | 'certificates' | 'resumes'

interface Rule {
  mimes: string[]
  maxBytes: number
  label: string
}

const MB = 1024 * 1024

/** Mirrors the limits enforced server-side by the bucket configuration in schema.sql. */
export const RULES: Record<Bucket, Rule> = {
  'profile-images': { mimes: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 3 * MB, label: 'JPG, PNG or WebP up to 3 MB' },
  'project-images': { mimes: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 5 * MB, label: 'JPG, PNG or WebP up to 5 MB' },
  certificates: { mimes: ['image/jpeg', 'image/png', 'application/pdf'], maxBytes: 10 * MB, label: 'JPG, PNG or PDF up to 10 MB' },
  resumes: { mimes: ['application/pdf'], maxBytes: 5 * MB, label: 'PDF up to 5 MB' },
}

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
}

export function validateFile(bucket: Bucket, file: File): string | null {
  const rule = RULES[bucket]
  if (!rule.mimes.includes(file.type)) return `Unsupported file type. Use ${rule.label}.`
  if (file.size > rule.maxBytes) return `File is too large. Use ${rule.label}.`
  if (file.size === 0) return 'The selected file is empty.'
  return null
}

export interface Uploaded {
  url: string
  path: string
  type: 'image' | 'pdf'
}

/** Uploads a validated file under a random name (never trusts the original file name). */
export async function uploadFile(bucket: Bucket, file: File, folder = ''): Promise<Uploaded> {
  const problem = validateFile(bucket, file)
  if (problem) throw new Error(problem)
  const path = `${folder ? folder + '/' : ''}${Date.now()}-${crypto.randomUUID()}.${EXT[file.type]}`
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw new Error(error.message)
  return { url: publicUrl(bucket, path), path, type: file.type === 'application/pdf' ? 'pdf' : 'image' }
}

export function publicUrl(bucket: Bucket, path: string, download?: string): string {
  return supabase.storage.from(bucket).getPublicUrl(path, download ? { download } : undefined).data.publicUrl
}

/** Best-effort cleanup; a failure must never block saving the record. */
export async function removeFile(bucket: Bucket, path?: string | null): Promise<void> {
  if (!path) return
  await supabase.storage.from(bucket).remove([path]).catch(() => undefined)
}
