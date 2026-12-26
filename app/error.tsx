'use client'

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'

export default function Error({
    error,
    reset,
}: {
    error: Error
    reset: () => void
}) {
    useEffect(() => {
        Sentry.captureException(error)
    }, [error])

    return (
        <div>
            <p>エラーが発生しました。もう一度お試しください。</p>
            <button onClick={reset}>再読み込み</button>
        </div>
    )
}
