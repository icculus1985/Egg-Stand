'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'

type SellerWaitlistCardProps = {
  standId: string
  standName: string
}

export default function SellerWaitlistCard({
  standId,
  standName,
}: SellerWaitlistCardProps) {
  const [emails, setEmails] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let active = true
    const supabase = createClient()

    supabase
      .from('stand_waitlist')
      .select('email')
      .eq('stand_id', standId)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return
        if (!error && data) {
          setEmails(data.map((row) => row.email))
        }
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [standId])

  async function handleCopy() {
    if (emails.length === 0) return
    await navigator.clipboard.writeText(emails.join(', '))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const count = emails.length
  const subject = encodeURIComponent(`${standName} is open on Porch N Pasture!`)
  const body = encodeURIComponent(
    `Hi neighbor,\n\n${standName} just restocked on Porch N Pasture. Check out what's available today:\nhttps://www.porchnpasture.com/stand/${standId}\n`
  )
  const mailtoHref = `mailto:?bcc=${encodeURIComponent(emails.join(','))}&subject=${subject}&body=${body}`

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-900/10 bg-[#FAF7F2] px-4 py-3">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex items-center rounded-full bg-[#2F5233]/10 px-2.5 py-1 text-xs font-semibold text-[#2F5233]">
          {loading
            ? 'Loading waitlist...'
            : `${count} ${count === 1 ? 'neighbor' : 'neighbors'} waiting`}
        </span>
      </div>

      {!loading && count > 0 && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-50"
          >
            {copied ? 'Copied!' : 'Copy Emails'}
          </button>
          <a
            href={mailtoHref}
            className="rounded-lg bg-[#2F5233] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#244028]"
          >
            Email Waitlist
          </a>
        </div>
      )}
    </div>
  )
}
