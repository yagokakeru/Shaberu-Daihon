'use server'

import { createClient } from '@/utils/supabase/server'
import { MESSAGES } from '@/lib/consts/messages'
import type { Message } from '@/types/message'

/**
 * お気に入りに登録
 * @param scriptID
 */
export const insertFavorite = async (scriptID: number): Promise<Message> => {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        console.error('Unauthorized')
        return {
            messageType: 'error',
            message: MESSAGES.UNAUTHORIZED,
        }
    }

    const { error } = await supabase.from('script_favorites').insert({
        script_id: scriptID,
        user_id: user.id,
    })

    if (error) {
        console.error(error)
        return {
            messageType: 'error',
            message: 'お気に入り登録に失敗しました。',
        }
    }

    return {
        messageType: 'success',
        message: 'お気に入りに登録しました。',
    }
}

/**
 * お気に入りを削除
 * @param scriptID
 */
export const deleteFavorite = async (scriptID: number): Promise<Message> => {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        console.error('Unauthorized')
        return {
            messageType: 'error',
            message: MESSAGES.UNAUTHORIZED,
        }
    }

    const { error } = await supabase
        .from('script_favorites')
        .delete()
        .eq('script_id', scriptID)
        .eq('user_id', user.id)

    if (error) {
        console.error(error)
        return {
            messageType: 'error',
            message: 'お気に入り削除に失敗しました。',
        }
    }

    return {
        messageType: 'success',
        message: 'お気に入りを削除しました。',
    }
}
