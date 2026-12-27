import { useState, useEffect } from 'react'
import Owner from './Owner'
import { supabase } from './supabase'
import { QRCodeSVG } from 'qrcode.react'

export default function App() {
  const [page, setPage] = useState('home')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [wallet, setWallet] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function loadCard(userId) {
    const { data, error } = await supabase
      .from('loyalty_wallets')
      .select('id, stamps, qr_token')
      .eq('customer_id', userId)
      .maybeSingle()

    if (error) throw error

    if (data) {
      setWallet(data)
      setPage('card')
    }
  }

  useEffect(() => {
    async function restore() {
      try {
        const { data, error } =
          await supabase.auth.getSession()

        if (error) throw error

        if (data.session?.user?.is_anonymous) {
          await loadCard(data.session.user.id)
        }
      } catch (error) {
        setMessage(error.message)
      }
    }

    restore()
  }, [])

  async function register(event) {
    event.preventDefault()
    setBusy(true)
    setMessage('')

    try {
      if (name.trim().length < 2 ||
          !/^09[0-9]{9}$/.test(phone.trim())) {
        throw new Error(
          'Enter your name and valid 11-digit mobile number.'
        )
      }

      const { data, error } =
        await supabase.auth.getSession()

      if (error) throw error

      let user = data.session?.user

      if (!user) {
        const result =
          await supabase.auth.signInAnonymously()

        if (result.error) throw result.error
        user = result.data.user
      }

      if (!user?.is_anonymous) {
        throw new Error('Please use a customer browser session.')
      }

      const result = await supabase.rpc(
        'register_customer',
        {
          p_name: name.trim(),
          p_phone: phone.trim()
        }
      )

      if (result.error) throw result.error

      await loadCard(user.id)

    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="app">
      <header className="header">
        <h1>POGZ</h1>
        <span>CAR RENTAL LOYALTY</span>
      </header>

      {page === 'home' && (
        <section className="hero">
          <p className="eyebrow">
            DRIVE MORE. EARN MORE.
          </p>
          <h2>Your loyalty deserves rewards.</h2>
          <p>Earn one stamp for every completed car rental.</p>
          <button onClick={() => setPage('register')}>
            Get Your Loyalty Card
          </button>
        </section>
      )}

      <section className="reward">
        <h3>YOUR NEXT REWARD</h3>
        <div className="amount">₱500 OFF</div>
        <p>Collect 5 stamps from completed rentals.</p>

        <div className="stamps">
          {[1, 2, 3, 4, 5].map(n => (
            <div
              className="stamp"
              key={n}
              style={{
                background:
                  wallet?.stamps >= n
                    ? '#D4AF37'
                    : undefined,
                color:
                  wallet?.stamps >= n
                    ? '#000'
                    : undefined
              }}
            >
              {wallet?.stamps >= n ? '✓' : n}
            </div>
          ))}
        </div>
      </section>

      {page === 'register' && (
        <section className="register">
          <h2>Get Your Loyalty Card</h2>
          <form
            onSubmit={register}
            style={{
              display: 'grid',
              gap: '12px'
            }}
          >
            <input
              placeholder="Full Name"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />

            <input
              type="tel"
              placeholder="09XXXXXXXXX"
              value={phone}
              maxLength={11}
              onChange={e => setPhone(e.target.value)}
              required
            />

            <button disabled={busy} type="submit">
              {busy ? 'Creating card...' : 'Create Loyalty Card'}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => setPage('home')}
            >
              Back
            </button>
          </form>
        </section>
      )}

      {page === 'card' && wallet && (
        <section
          className="register"
          style={{ textAlign: 'center' }}
        >
          <h2>Your Digital Loyalty Card</h2>

          <p>{wallet.stamps} / 5 stamps</p>

          {wallet.qr_token && (
            <div style={{
              background: '#fff',
              padding: '16px',
              display: 'inline-block',
              borderRadius: '12px'
            }}>
              <QRCodeSVG
                value={wallet.qr_token}
                size={200}
                level="M"
                marginSize={4}
              />
            </div>
          )}

          <p>Show this QR code to the owner.</p>
          <p>Save a screenshot of your loyalty card.</p>

          {wallet.stamps >= 5 && (
            <h3>Reward Available: ₱500 OFF</h3>
          )}

          <button onClick={() => window.location.reload()}>
            Refresh My Stamps
          </button>
        </section>
      )}

      {message && (
        <p role="alert" style={{
          color: '#ff7777',
          padding: '12px'
        }}>
          {message}
        </p>
      )}

      <footer>POGZ CAR RENTAL · NABUNTURAN</footer>
    </main>
  )
}export function Root() {
  return window.location.pathname === '/owner'
    ? <Owner />
    : <App />
}
