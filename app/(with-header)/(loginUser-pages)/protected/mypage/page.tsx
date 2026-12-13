import { MypageComponent } from '@/components/app/loginUser-pages/mypage'
import { getUserPlan } from '@/lib/functions/profile/getUserPlan'
import type { Metadata } from 'next'
import { isGuestUser } from '@/lib/functions/profile/isGuestUser'

export const metadata: Metadata = {
    title: 'マイページ',
    robots: { index: false },
}

export default async function Mypage() {
    const userPlan = await getUserPlan()
    const isguestuser = await isGuestUser()

    return <MypageComponent userPlan={userPlan} isGuestUser={isguestuser} />
}
