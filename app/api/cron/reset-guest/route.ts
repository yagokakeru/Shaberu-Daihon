/**
 * リセット用のCronジョブAPIルート
 * ゲストユーザーのデータをリセットする処理を実行。
 */
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createClientAdmin } from '@supabase/supabase-js'
import { GUEST_SAMPLE_SCRIPTS } from '@/lib/consts/guest/sampleScript'

const GUEST_PROFILE_NAME = 'ゲストユーザー'
const GUEST_PLAN_NAME = 'スタンダード'

export async function GET(request: NextRequest) {
    // 認証ヘッダーを確認して、Cronジョブからのリクエストかどうかを検証
    const auth = request.headers.get('authorization')
    if (
        !process.env.CRON_SECRET ||
        auth !== `Bearer ${process.env.CRON_SECRET}`
    ) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // ゲストユーザーのメールアドレスを取得し、環境変数が設定されているか確認
    const guestEmail = process.env.GUEST_USER_EMAIL
    if (!guestEmail) {
        console.error('[reset-guest] GUEST_USER_EMAIL が設定されていません')
        return NextResponse.json(
            { error: 'Server misconfigured' },
            { status: 500 }
        )
    }

    // Supabaseの管理者クライアントを作成
    const supabaseAdmin = createClientAdmin(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        {
            auth: {
                autoRefreshToken: false,
                persistSession: false,
            },
        }
    )

    // ゲストユーザーのIDを取得
    const { data: profile, error: profileError } = await supabaseAdmin
        .from('profile')
        .select('supabase_uuid')
        .eq('email', guestEmail)
        .single()

    if (profileError || !profile) {
        console.error(
            '[reset-guest] ゲストのプロフィールが見つかりません',
            profileError
        )
        return NextResponse.json({ error: 'Guest not found' }, { status: 500 })
    }
    const guestId = profile.supabase_uuid

    // ゲストユーザーのお気に入りを削除
    const { error: favError } = await supabaseAdmin
        .from('script_favorites')
        .delete()
        .eq('user_id', guestId)
    if (favError) {
        console.error(
            '[reset-guest] ゲストのお気に入りの削除に失敗しました',
            favError
        )
        return NextResponse.json(
            { error: 'Reset failed by favorite deletion' },
            { status: 500 }
        )
    }

    // ゲストユーザーの台本を削除
    const { error: scriptError } = await supabaseAdmin
        .from('script')
        .delete()
        .eq('user_id', guestId)
    if (scriptError) {
        console.error(
            '[reset-guest] ゲストの台本の削除に失敗しました',
            scriptError
        )
        return NextResponse.json(
            { error: 'Reset failed by script deletion' },
            { status: 500 }
        )
    }

    // ゲストユーザーのサンプル台本を挿入
    const { error: insertError } = await supabaseAdmin
        .from('script')
        .insert(
            GUEST_SAMPLE_SCRIPTS.map((script) => ({
                ...script,
                user_id: guestId,
            }))
        )
    if (insertError) {
        console.error(
            '[reset-guest] ゲストのサンプル台本の挿入に失敗しました',
            insertError
        )
        return NextResponse.json(
            { error: 'Reset failed by sample script insertion' },
            { status: 500 }
        )
    }

    // ゲストユーザーのアバター画像をデフォルトにリセット
    const { data: files, error: filesError } = await supabaseAdmin.storage
        .from('avatars')
        .list(guestId)
    if (filesError) {
        console.error(
            '[reset-guest] ゲストのアバター画像の取得に失敗しました',
            filesError
        )
    }
    if (files && files.length > 0) {
        const { error: removeError } = await supabaseAdmin.storage
            .from('avatars')
            .remove(files.map((file) => `${guestId}/${file.name}`))
        if (removeError) {
            console.error(
                '[reset-guest] ゲストのアバター画像の削除に失敗しました',
                removeError
            )
        }
    }

    // プロフィール情報をデフォルトに戻す
    const { error: updateProfileError } = await supabaseAdmin
        .from('profile')
        .update({ name: GUEST_PROFILE_NAME, avatar_url: null })
        .eq('supabase_uuid', guestId)
    if (updateProfileError) {
        console.error(
            '[reset-guest] ゲストのプロフィールの更新に失敗しました',
            updateProfileError
        )
        return NextResponse.json(
            { error: 'Reset failed by profile update' },
            { status: 500 }
        )
    }

    // ゲストユーザーのプランをスタンダードにする
    const { data: plan, error: planError } = await supabaseAdmin
        .from('plan')
        .select('id, stripe_price_id')
        .eq('name', GUEST_PLAN_NAME)
        .single()
    if (planError || !plan) {
        console.error(
            '[reset-guest] ゲストのプランの取得に失敗しました',
            planError
        )
        return NextResponse.json(
            { error: 'Reset failed by plan retrieval' },
            { status: 500 }
        )
    }

    const { error: updatePlanError } = await supabaseAdmin
        .from('subscription')
        .update({ plan_id: plan.id, price_id: plan.stripe_price_id })
        .eq('user_id', guestId)
    if (updatePlanError) {
        console.error(
            '[reset-guest] ゲストのプランの更新に失敗しました',
            updatePlanError
        )
        return NextResponse.json(
            { error: 'Reset failed by plan update' },
            { status: 500 }
        )
    }

    return NextResponse.json(
        { message: 'Guest reset successfully' },
        { status: 200 }
    )
}
