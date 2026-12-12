/**
 * ゲストユーザーかどうかを判定する関数
 */
import { cache } from 'react'
import { createClient } from '@/utils/supabase/server'

export const isGuestUser = cache(async (): Promise<boolean> => {
    const guestEmail = process.env.GUEST_USER_EMAIL
    if (!guestEmail) return false

    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()
    return !!user && user.email === guestEmail
})
