import { updatePassword } from './actions'
import { PasswordInput } from '@/components/ui/password-input'
import { getTranslations } from 'next-intl/server'

const ERRORS = ['short', 'mismatch', 'failed'] as const

export default async function ResetPasswordPage(
  props: {
    searchParams: Promise<{ error?: string }>
  }
) {
  const searchParams = await props.searchParams;
  const t = await getTranslations('auth.resetPassword')
  // Fork Duollab: the action sends an error code; the text is translated here.
  const code = ERRORS.find((e) => e === searchParams.error) ?? (searchParams.error ? 'failed' : null)
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
      <h1 className="text-xl font-semibold text-gray-900 mb-6">{t('heading')}</h1>

      {code && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
          {t(`errors.${code}`)}
        </div>
      )}

      <form action={updatePassword} className="space-y-4">
        <PasswordInput
          id="password"
          name="password"
          label={t('newPasswordLabel')}
          placeholder={t('newPasswordPlaceholder')}
          required
          autoComplete="new-password"
        />
        <PasswordInput
          id="confirm"
          name="confirm"
          label={t('confirmLabel')}
          placeholder={t('confirmPlaceholder')}
          required
          autoComplete="new-password"
        />
        <button
          type="submit"
          className="w-full bg-blue-600 text-white rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          {t('submitButton')}
        </button>
      </form>
    </div>
  )
}
