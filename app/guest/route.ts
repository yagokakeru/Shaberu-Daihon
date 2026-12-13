/**
 * ゲストユーザーのサインイン用APIルート
 * 招待トークンを使用してゲストユーザーをサインインさせる処理を行う。
 */
import { createClient } from '@/utils/supabase/server'
import { encodedRedirect } from '@/utils/utils'
import { NextResponse } from 'next/server'
import { MESSAGES } from '@/lib/consts/messages'

export async function GET(request: Request) {
    const requestUrl = new URL(request.url)
    const token = requestUrl.searchParams.get('token')
    const origin = requestUrl.origin
    const allowTokens =
        process.env.GUEST_INVITE_TOKENS?.split(',')
            .map((t) => t.trim())
            .filter(Boolean) || []
    const email = process.env.GUEST_USER_EMAIL || ''
    const password = process.env.GUEST_USER_PASSWORD || ''

    if (!email || !password) {
        console.error(
            'GUEST_USER_EMAIL または GUEST_USER_PASSWORD が設定されていません'
        )
        return encodedRedirect(
            'error',
            '/sign-in',
            MESSAGES.GUEST_USER_SIGN_IN_DENIED
        )
    }

    if (!token || !allowTokens.includes(token)) {
        console.error('無効な招待トークンでアクセスされました')
        return encodedRedirect(
            'error',
            '/sign-in',
            MESSAGES.GUEST_USER_SIGN_IN_WITHOUT_TOKEN
        )
    }

    const supabase = await createClient()
    const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
    })

    if (error) {
        console.error('ゲストユーザーのサインインに失敗しました', error)
        return encodedRedirect(
            'error',
            '/sign-in',
            MESSAGES.GUEST_USER_SIGN_IN_DENIED
        )
    }

    return NextResponse.redirect(`${origin}/protected`)
}
