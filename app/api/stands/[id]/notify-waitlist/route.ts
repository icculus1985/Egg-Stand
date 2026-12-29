import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: standId } = await params
  const authHeader = req.headers.get('authorization')

  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Create a Supabase client scoped to the logged-in seller's JWT (RLS applies)
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: {
        headers: { Authorization: authHeader },
      },
    }
  )

  const { data: userData, error: userErr } = await supabase.auth.getUser()
  if (userErr || !userData.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Confirm the caller owns this stand
  const { data: stand, error: standErr } = await supabase
    .from('stands')
    .select('id, name, owner_id')
    .eq('id', standId)
    .eq('owner_id', userData.user.id)
    .maybeSingle()

  if (standErr || !stand) {
    return NextResponse.json({ error: 'Stand not found' }, { status: 404 })
  }

  // Only email neighbors who haven't been notified in the last 7 days
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  const { data: waitlist, error: listErr } = await supabase
    .from('stand_waitlist')
    .select('id, email')
    .eq('stand_id', standId)
    .or(`notified_at.is.null,notified_at.lt.${sevenDaysAgo}`)

  if (listErr) {
    return NextResponse.json({ error: listErr.message }, { status: 500 })
  }

  if (!waitlist || waitlist.length === 0) {
    return NextResponse.json({ sent: 0 })
  }

  const standUrl = `https://www.porchnpasture.com/stand/${stand.id}`
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || 'Porch N Pasture <hello@porchnpasture.com>'

  const emails = waitlist.map((entry) => ({
    from: fromEmail,
    to: entry.email,
    subject: `${stand.name} is open on Porch N Pasture!`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; color: #292524;">
        <h2 style="color: #2F5233;">${stand.name} just reopened!</h2>
        <p>Fresh items are back in stock. Reserve what you want before it sells out:</p>
        <p style="margin: 24px 0;">
          <a href="${standUrl}" style="background-color: #2F5233; color: #ffffff; padding: 12px 20px; border-radius: 10px; text-decoration: none; font-weight: 600;">
            View Stand
          </a>
        </p>
        <p style="font-size: 12px; color: #78716c;">
          You received this because you asked to be notified when ${stand.name} reopens on Porch N Pasture.
        </p>
      </div>
    `,
  }))

  // Resend batch API supports up to 100 emails per request
  const { error: sendErr } = await resend.batch.send(emails.slice(0, 100))
  if (sendErr) {
    return NextResponse.json({ error: sendErr.message }, { status: 500 })
  }

  // Mark rows as notified
  const notifiedIds = waitlist.slice(0, 100).map((row) => row.id)
  await supabase
    .from('stand_waitlist')
    .update({ notified_at: new Date().toISOString() })
    .in('id', notifiedIds)

  return NextResponse.json({ sent: notifiedIds.length })
}
