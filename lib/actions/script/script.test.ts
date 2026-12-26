import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createScript } from '@/lib/actions/script/createScript'
import { deleteFavorite, insertFavorite } from '@/lib/actions/script/favorite'
import { getAllScript } from '@/lib/actions/script/getScript'
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { MESSAGES } from '@/lib/consts/messages'

vi.mock('@/utils/supabase/server', () => ({
    createClient: vi.fn(),
}))
vi.mock('next/navigation', () => ({
    redirect: vi.fn(),
}))
vi.mock('@/lib/actions/script/getActiveScriptIds', () => ({
    getActiveScriptIds: vi.fn().mockResolvedValue(new Set([1])),
}))
vi.mock('@/lib/functions/script/isScriptLocked', () => ({
    isScriptLocked: vi.fn(),
}))

const mockSupabase = (user: { id: string } | null, from = vi.fn()) => {
    vi.mocked(createClient).mockResolvedValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user } }) },
        from,
    } as unknown as Awaited<ReturnType<typeof createClient>>)
    return from
}

const unauthorized = {
    messageType: 'error',
    message: MESSAGES.UNAUTHORIZED,
}

beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('createScript', () => {
    it('未ログインの場合、DBを操作せずエラーメッセージを返す', async () => {
        const from = mockSupabase(null)

        expect(await createScript()).toEqual(unauthorized)
        expect(from).not.toHaveBeenCalled()
        expect(redirect).not.toHaveBeenCalled()
    })

    it('セッションのユーザーIDで台本を作成し、編集ページへredirectする', async () => {
        const insert = vi.fn().mockReturnValue({
            select: vi
                .fn()
                .mockResolvedValue({ data: [{ id: 10 }], error: null }),
        })
        mockSupabase({ id: 'user-1' }, vi.fn().mockReturnValue({ insert }))

        await createScript()

        expect(insert).toHaveBeenCalledWith(
            expect.objectContaining({ user_id: 'user-1' })
        )
        expect(redirect).toHaveBeenCalledWith('/protected/script/edit/10')
    })
})

describe('insertFavorite', () => {
    it('未ログインの場合、DBを操作せずエラーメッセージを返す', async () => {
        const from = mockSupabase(null)

        expect(await insertFavorite(1)).toEqual(unauthorized)
        expect(from).not.toHaveBeenCalled()
    })

    it('セッションのユーザーIDでお気に入りを登録する', async () => {
        const insert = vi.fn().mockResolvedValue({ error: null })
        mockSupabase({ id: 'user-1' }, vi.fn().mockReturnValue({ insert }))

        const result = await insertFavorite(1)

        expect(insert).toHaveBeenCalledWith({ script_id: 1, user_id: 'user-1' })
        expect(result.messageType).toBe('success')
    })

    it('DBがエラーを返した場合、エラーメッセージを返す', async () => {
        const insert = vi.fn().mockResolvedValue({ error: { message: 'boom' } })
        mockSupabase({ id: 'user-1' }, vi.fn().mockReturnValue({ insert }))

        expect((await insertFavorite(1)).messageType).toBe('error')
    })
})

describe('deleteFavorite', () => {
    // .delete().eq('script_id', ...).eq('user_id', ...) の形で呼ばれる
    const mockDelete = (error: { message: string } | null) => {
        const eqUser = vi.fn().mockResolvedValue({ error })
        const eqScript = vi.fn().mockReturnValue({ eq: eqUser })
        mockSupabase(
            { id: 'user-1' },
            vi.fn().mockReturnValue({
                delete: vi.fn().mockReturnValue({ eq: eqScript }),
            })
        )
        return { eqScript, eqUser }
    }

    it('未ログインの場合、DBを操作せずエラーメッセージを返す', async () => {
        const from = mockSupabase(null)

        expect(await deleteFavorite(1)).toEqual(unauthorized)
        expect(from).not.toHaveBeenCalled()
    })

    it('セッションのユーザーIDのお気に入りだけを削除する', async () => {
        const { eqScript, eqUser } = mockDelete(null)

        const result = await deleteFavorite(1)

        expect(eqScript).toHaveBeenCalledWith('script_id', 1)
        expect(eqUser).toHaveBeenCalledWith('user_id', 'user-1')
        expect(result.messageType).toBe('success')
    })

    it('DBがエラーを返した場合、エラーメッセージを返す', async () => {
        mockDelete({ message: 'boom' })

        expect((await deleteFavorite(1)).messageType).toBe('error')
    })
})

describe('getAllScript', () => {
    it('未ログインの場合、DBを操作せずエラーを返す', async () => {
        const from = mockSupabase(null)

        expect(await getAllScript()).toEqual({
            success: false,
            error: MESSAGES.UNAUTHORIZED,
        })
        expect(from).not.toHaveBeenCalled()
    })

    it('セッションのユーザーIDの台本を取得する', async () => {
        const eq = vi.fn().mockResolvedValue({
            data: [{ id: 1, script_favorites: [{ id: 5 }] }],
            error: null,
        })
        mockSupabase(
            { id: 'user-1' },
            vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ eq }) })
        )

        const result = await getAllScript()

        expect(eq).toHaveBeenCalledWith('user_id', 'user-1')
        expect(result).toEqual({
            success: true,
            data: [{ id: 1, isFavorite: true, isLocked: false }],
        })
    })
})
