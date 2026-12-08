import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { getBusinessForOwner } from '@/lib/business'
import { apiError } from '@/lib/api-error'

// Cover photo for the public booking page (fork Duollab, migration 039).
// Same storage convention as the logo (app/api/business/logo/route.ts): the
// public `logos` bucket, one folder per business, previous file removed on
// replace. Photos only (no SVG) and a larger size limit than the logo.

const BUCKET = 'logos'

const ALLOWED_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
}
const MAX_SIZE = 5 * 1024 * 1024 // 5MB

function keyFromPublicUrl(url: string): string | null {
  const marker = `/storage/v1/object/public/${BUCKET}/`
  const i = url.indexOf(marker)
  if (i === -1) return null
  const key = url.slice(i + marker.length)
  return key.length > 0 ? key : null
}

async function removeStored(url: string | null | undefined, keep?: string) {
  if (!url) return
  const oldKey = keyFromPublicUrl(url)
  if (!oldKey || oldKey === keep) return
  try {
    await createServiceClient().storage.from(BUCKET).remove([oldKey])
  } catch {
    /* best-effort cleanup */
  }
}

// ── POST — upload cover ──────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return await apiError('unauthorized', 401)

    const business = await getBusinessForOwner(user.id)
    if (!business) return await apiError('businessNotFound', 404)

    let formData: FormData
    try {
      formData = await req.formData()
    } catch {
      return await apiError('invalidForm', 400)
    }

    const file = formData.get('cover')
    if (!(file instanceof File)) {
      return await apiError('noFile', 400)
    }

    const ext = ALLOWED_TYPES[file.type]
    if (!ext) {
      return await apiError('invalidType', 400, { types: 'PNG, JPG, WebP' })
    }
    if (file.size > MAX_SIZE) {
      return await apiError('tooLarge', 400, { max: '5 MB' })
    }

    const admin = createServiceClient()
    const key = `${business.id}/cover-${Date.now()}.${ext}`
    const buffer = Buffer.from(await file.arrayBuffer())

    const { error: uploadError } = await admin.storage
      .from(BUCKET)
      .upload(key, buffer, { contentType: file.type, upsert: true })

    if (uploadError) {
      console.error('[business/cover POST] storage upload error:', uploadError.message)
      return await apiError('uploadFailed', 500)
    }

    const { data: { publicUrl } } = admin.storage.from(BUCKET).getPublicUrl(key)

    const { error: updateError } = await supabase
      .from('businesses')
      .update({ cover_url: publicUrl })
      .eq('id', business.id)

    if (updateError) {
      console.error('[business/cover POST] businesses update error:', updateError.message)
      return await apiError('dbError', 500)
    }

    await removeStored((business as { cover_url?: string | null }).cover_url, key)

    return NextResponse.json({ cover_url: publicUrl })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[business/cover POST] unhandled error:', msg)
    return await apiError('serverError', 500)
  }
}

// ── DELETE — remove cover ────────────────────────────────────────────────────

export async function DELETE() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return await apiError('unauthorized', 401)

    const business = await getBusinessForOwner(user.id)
    if (!business) return await apiError('businessNotFound', 404)

    await removeStored((business as { cover_url?: string | null }).cover_url)

    const { error: updateError } = await supabase
      .from('businesses')
      .update({ cover_url: null })
      .eq('id', business.id)

    if (updateError) {
      console.error('[business/cover DELETE] businesses update error:', updateError.message)
      return await apiError('dbError', 500)
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[business/cover DELETE] unhandled error:', msg)
    return await apiError('serverError', 500)
  }
}
