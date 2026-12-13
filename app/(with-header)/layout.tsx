import Header from '@/components/header'
import Footer from '@/components/footer'
import { getUserPlan } from '@/lib/functions/profile/getUserPlan'
import { isGuestUser } from '@/lib/functions/profile/isGuestUser'

export default async function WithHeaderLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const userPlan = await getUserPlan()
    const isguestuser = await isGuestUser()

    return (
        <main className="min-h-screen flex flex-col">
            <Header userPlan={userPlan} isGuestUser={isguestuser} />
            <div className="flex-1">{children}</div>
            <Footer />
        </main>
    )
}
