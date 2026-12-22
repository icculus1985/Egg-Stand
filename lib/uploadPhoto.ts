import { createClient } from '@/lib/supabase'

export async function uploadStandPhoto(file: File): Promise<string> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) throw new Error('Please sign in to upload photos.')
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Photo must be smaller than 5 MB.')
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const filePath = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('stand-photos')
    .upload(filePath, file, { upsert: true })

  if (uploadError) throw uploadError

  const { data } = supabase.storage.from('stand-photos').getPublicUrl(filePath)
  return data.publicUrl
}
