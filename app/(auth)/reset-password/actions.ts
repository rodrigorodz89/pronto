'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function updatePassword(formData: FormData) {
  const password = formData.get('password') as string
  const confirm = formData.get('confirm') as string

  if (password.length < 8) {
    redirect('/reset-password?error=short')
  }

  if (password !== confirm) {
    redirect('/reset-password?error=mismatch')
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })

  if (error) {
    console.error('[reset-password] updateUser error:', error.message)
    redirect('/reset-password?error=failed')
  }

  redirect('/dashboard')
}
