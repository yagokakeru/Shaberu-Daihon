'use server'

import { createClient } from '@/utils/supabase/server'
import { profileFormValues } from '@/lib/validation/schema'
import { MESSAGES } from '@/lib/consts/messages'
import type { Message } from '@/types/message'

export const updateProfile = async (
    formData: profileFormValues
): Promise<Message> => {
    const supabase = await createClient()
    const { name } = formData
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        return {
            messageType: 'error',
            message: MESSAGES.UNAUTHORIZED,
        }
    }

    // プロフィール情報を更新
    const { error } = await supabase
        .from('profile')
        .update({ name })
        .eq('supabase_uuid', user.id)

    if (!error) {
        return {
            messageType: 'success',
            message: 'プロフィールを更新しました。',
        }
    } else {
        return {
            messageType: 'error',
            message: `プロフィールを更新できませんでした。${error?.message}`,
        }
    }
}
