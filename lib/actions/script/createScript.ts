'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { SCRIPT_DEFAULT } from '@/lib/consts/script/script'
import { MESSAGES } from '@/lib/consts/messages'
import type { Message } from '@/types/message'

export const createScript = async (): Promise<Message> => {
    // 新規ファイルをDBに追加
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        return {
            messageType: 'error',
            message: MESSAGES.UNAUTHORIZED,
        }
    }

    const { data: script, error } = await supabase
        .from('script')
        .insert({
            user_id: user.id,
            title: SCRIPT_DEFAULT.NAME,
            content: SCRIPT_DEFAULT.CONTENT,
        })
        .select()

    if (error) {
        console.error(error)

        if (error.code === '42501') {
            return {
                messageType: 'error',
                message:
                    '台本の作成上限に達しています。プランをアップグレードしてください。',
            }
        }
        return {
            messageType: 'error',
            message: `新規作成に失敗しました。`,
        }
    }

    // 追加したファイルの情報をもとにeditページに遷移
    redirect(`/protected/script/edit/${script[0].id}`)
}
