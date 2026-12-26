import { describe, it, expect, vi, beforeEach } from 'vitest'
import { updateProfile } from '@/lib/actions/auth/updateProfile'
import { uploadImage } from '@/lib/actions/auth/uploadImage'
import { deleteImage } from '@/lib/actions/auth/deleteImage'
import { createClient } from '@/utils/supabase/server'
import { MESSAGES } from '@/lib/consts/messages'
import type { profileFormValues } from '@/lib/validation/schema'

vi.mock('@/utils/supabase/server', () => ({
    createClient: vi.fn(),
}))

const OLD_PATH = 'user-1/old.png'

// profileテーブルとavatarsストレージを使う3つのactionで共通の偽物
const mockSupabase = (user: { id: string } | null) => {
    const selectEq = vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({ data: { avatar_url: OLD_PATH } }),
    })
    const updateEq = vi.fn().mockResolvedValue({ error: null })
    const update = vi.fn().mockReturnValue({ eq: updateEq })
    const from = vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({ eq: selectEq }),
        update,
    })
    const upload = vi.fn().mockResolvedValue({ error: null })
    const remove = vi.fn().mockResolvedValue({ error: null })
    const storageFrom = vi.fn().mockReturnValue({ upload, remove })

    vi.mocked(createClient).mockResolvedValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user } }) },
        from,
        storage: { from: storageFrom },
    } as unknown as Awaited<ReturnType<typeof createClient>>)

    return { from, selectEq, update, updateEq, storageFrom, upload, remove }
}

const formData = { name: '鈴木一郎' } as profileFormValues
const file = new File(['dummy'], 'avatar.png', { type: 'image/png' })

beforeEach(() => {
    vi.clearAllMocks()
})

describe('未ログインの場合', () => {
    it.each([
        ['updateProfile', () => updateProfile(formData)],
        ['uploadImage', () => uploadImage(file)],
        ['deleteImage', () => deleteImage()],
    ])(
        '%sはDBとストレージを操作せずエラーメッセージを返す',
        async (_name, action) => {
            const { from, storageFrom } = mockSupabase(null)

            expect(await action()).toEqual({
                messageType: 'error',
                message: MESSAGES.UNAUTHORIZED,
            })
            expect(from).not.toHaveBeenCalled()
            expect(storageFrom).not.toHaveBeenCalled()
        }
    )
})

describe('ログイン中の場合', () => {
    it('updateProfileはセッションのユーザーIDのプロフィールを更新する', async () => {
        const { update, updateEq } = mockSupabase({ id: 'user-1' })

        const result = await updateProfile(formData)

        expect(update).toHaveBeenCalledWith({ name: '鈴木一郎' })
        expect(updateEq).toHaveBeenCalledWith('supabase_uuid', 'user-1')
        expect(result.messageType).toBe('success')
    })

    it('uploadImageはセッションのユーザーIDのフォルダに保存し、古い画像を削除する', async () => {
        const { selectEq, update, updateEq, upload, remove } = mockSupabase({
            id: 'user-1',
        })

        const result = await uploadImage(file)

        const path = upload.mock.calls[0][0]
        expect(path).toMatch(/^user-1\/\d+-avatar\.png$/)
        expect(selectEq).toHaveBeenCalledWith('supabase_uuid', 'user-1')
        expect(update).toHaveBeenCalledWith({ avatar_url: path })
        expect(updateEq).toHaveBeenCalledWith('supabase_uuid', 'user-1')
        expect(remove).toHaveBeenCalledWith([OLD_PATH])
        expect(result).toMatchObject({
            messageType: 'success',
            avatarUrl: path,
        })
    })

    it('deleteImageはセッションのユーザーIDの画像を削除する', async () => {
        const { selectEq, update, updateEq, remove } = mockSupabase({
            id: 'user-1',
        })

        const result = await deleteImage()

        expect(selectEq).toHaveBeenCalledWith('supabase_uuid', 'user-1')
        expect(remove).toHaveBeenCalledWith([OLD_PATH])
        expect(update).toHaveBeenCalledWith({ avatar_url: '' })
        expect(updateEq).toHaveBeenCalledWith('supabase_uuid', 'user-1')
        expect(result.messageType).toBe('success')
    })
})
