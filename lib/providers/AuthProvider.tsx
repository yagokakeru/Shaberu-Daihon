'use client'

import { useState, useEffect } from 'react'
import { Provider, createStore } from 'jotai'
import { userProfileAtom } from '@/lib/atoms/authUser'
import { userProfile } from '@/types/userProfile'

export function AuthProvider({
    children,
    userProfile,
}: {
    children: React.ReactNode
    userProfile: userProfile | null
}) {
    // 再レンダリングしてもstoreを作り直さないようにuseStateで保持する
    const [store] = useState(() => {
        const store = createStore()
        store.set(userProfileAtom, userProfile ?? null)
        return store
    })
    // userProfileが更新されたらuserProfileAtomも更新する
    useEffect(() => {
        store.set(userProfileAtom, userProfile ?? null)
    }, [store, userProfile])

    return <Provider store={store}>{children}</Provider>
}
