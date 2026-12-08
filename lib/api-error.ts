/**
 * JSON error for route handlers, in the dashboard language (fork Duollab).
 * The message comes from messages/<locale>.json › apiErrors; the locale is read
 * from the dashboard_locale cookie by i18n/request.ts, as in server components.
 * Technical details stay in the server log, never in the message.
 */
import { NextResponse } from 'next/server'
import { getTranslations } from 'next-intl/server'

export type ApiErrorCode =
  | 'unauthorized' | 'businessNotFound' | 'notFound' | 'invalidForm' | 'invalidJson' | 'noFile'
  | 'invalidType' | 'tooLarge' | 'uploadFailed' | 'dbError' | 'serverError' | 'invalidLocale'

export async function apiError(code: ApiErrorCode, status: number, values?: Record<string, string>) {
  let message: string = code
  try {
    const t = await getTranslations('apiErrors')
    message = t(code, values)
  } catch {
    // no request context (tests): the code itself is the message
  }
  return NextResponse.json({ error: message, code }, { status })
}
