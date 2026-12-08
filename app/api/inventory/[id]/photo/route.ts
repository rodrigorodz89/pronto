import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { NextRequest, NextResponse } from 'next/server'
import { apiError } from '@/lib/api-error'

export async function POST(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return await apiError('unauthorized', 401)

    const { data: business } = await supabase
      .from('businesses').select('id').eq('owner_id', user.id)
      .order('created_at', { ascending: true }).limit(1).maybeSingle()
    if (!business) {
      console.error('[inventory/[id]/photo] authenticated owner has no business row:', user.id)
      return await apiError('notFound', 404)
    }

    // Verify the item belongs to this business before touching Storage or the DB row.
    const { data: item } = await supabase
      .from('inventory_items')
      .select('id')
      .eq('id', params.id)
      .eq('business_id', business.id)
      .maybeSingle()
    if (!item) return await apiError('notFound', 404)

    const formData = await req.formData()
    const file = formData.get('file')
    if (!(file instanceof File)) return await apiError('noFile', 400)

    if (file.size > 2 * 1024 * 1024) {
      return await apiError('tooLarge', 400, { max: '2 MB' })
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      return await apiError('invalidType', 400, { types: 'PNG, JPG, WebP' })
    }

    const ext = file.name.split('.').pop()
    const path = `products/${business.id}/${params.id}/${Date.now()}.${ext}`
    const buffer = Buffer.from(await file.arrayBuffer())

    // Storage bucket has no policies for authenticated writes (see the
    // "create a public bucket" step below) — service role is used only for
    // this one upload call. The ownership check above and the DB update
    // below both stay on the RLS-scoped client, so this route can never
    // read or write another business's item.
    // Upload to Supabase Storage bucket 'inventory'
    // Create a public bucket named 'inventory' in Supabase Dashboard → Storage
    const admin = createServiceClient()
    const { error: uploadError } = await admin.storage
      .from('inventory')
      .upload(path, buffer, {
        contentType: file.type,
        upsert: true,
      })

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 })
    }

    const { data: { publicUrl } } = admin.storage
      .from('inventory')
      .getPublicUrl(path)

    const { error: updateError } = await supabase
      .from('inventory_items')
      .update({ photo_url: publicUrl })
      .eq('id', params.id)

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    return NextResponse.json({ url: publicUrl })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[inventory/[id]/photo POST] unhandled error:', msg)
    return await apiError('serverError', 500)
  }
}
