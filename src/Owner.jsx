
import { useState, useEffect } from 'react'
import { supabase } from './supabase'
import { Html5QrcodeScanner } from 'html5-qrcode'

export default function Owner() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authorized, setAuthorized] = useState(false)
  const [token, setToken] = useState('')
  const [wallet, setWallet] = useState(null)
  const [scanning, setScanning] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function verifyOwner(user) {
    if (!user || user.is_anonymous) {
      setAuthorized(false)
      return
    }

    const { data, error } = await supabase
      .from('business_members')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'owner')
      .limit(1)

    if (error) throw error

    setAuthorized(Boolean(data?.length))

    if (!data?.length) {
      throw new Error('Owner access required.')
    }
  }

  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (error) throw error
        return verifyOwner(data.session?.user)
      })
      .catch(error => setMessage(error.message))
  }, [])

  async function login(e) {
    e.preventDefault()
    setBusy(true)
    setMessage('')

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email,
          password
        })

      if (error) throw error

      await verifyOwner(data.user)
      setPassword('')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function findCard(value) {
    setBusy(true)
    setMessage('')
    setWallet(null)

    try {
      const cleanToken = value.trim()
      setToken(cleanToken)

      const { data, error } = await supabase
        .from('loyalty_wallets')
        .select('id, stamps, qr_token')
        .eq('qr_token', cleanToken)
        .single()

      if (error) throw error
      setWallet(data)
    } catch (error) {
      setMessage('Card unavailable: ' + error.message)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (!scanning || !authorized) return

    let handled = false

    const scanner = new Html5QrcodeScanner(
      'pogz-reader',
      {
        fps: 10,
        qrbox: { width: 220, height: 220 }
      },
      false
    )

    scanner.render(
      decodedText => {
        if (handled) return
        handled = true
        setScanning(false)
        findCard(decodedText)
      },
      () => {}
    )

    return () => {
      handled = true
      scanner.clear().catch(() => {})
    }
  }, [scanning, authorized])

  async function updateCard(action) {
    if (!wallet || busy) return

    const redeem = action === 'owner_redeem_reward'

    if (!window.confirm(
      redeem
        ? 'Redeem ₱500 reward and deduct 5 stamps?'
        : 'Confirm one completed car rental?'
    )) return

    setBusy(true)
    setMessage('')

    try {
      const { data, error } = await supabase.rpc(
        action,
        { p_qr_token: wallet.qr_token }
      )

      if (error) throw error

      setWallet(previous => ({
        ...previous,
        stamps: data
      }))

      setMessage(
        redeem
          ? '₱500 reward redeemed successfully!'
          : 'Rental stamp added successfully!'
      )
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function logout() {
    setScanning(false)
    const { error } = await supabase.auth.signOut()

    if (error) {
      setMessage(error.message)
      return
    }

    setAuthorized(false)
    setWallet(null)
    setToken('')
    setMessage('')
  }

  return (
    <main className="app">
      <header className="header">
        <h1>POGZ</h1>
        <span>OWNER DASHBOARD</span>
      </header>

      {!authorized ? (
        <section className="register">
          <h2>Owner Login</h2>

          <form
            onSubmit={login}
            style={{ display: 'grid', gap: 12 }}
          >
            <input
              type="email"
              placeholder="Owner email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />

            <button disabled={busy}>
              {busy ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </section>
      ) : (
        <section className="register">
          <h2>Manage Loyalty Cards</h2>

          <div style={{ display: 'grid', gap: 12 }}>
            <button
              disabled={busy}
              onClick={() => setScanning(!scanning)}
            >
              {scanning ? 'Close Scanner' : 'Scan Customer QR'}
            </button>

            {scanning && (
              <div
                id="pogz-reader"
                style={{
                  background: '#fff',
                  color: '#111',
                  borderRadius: 12
                }}
              />
            )}

            <input
              placeholder="Enter QR token manually"
              value={token}
              onChange={e => setToken(e.target.value)}
            />

            <button
              disabled={busy || !token.trim()}
              onClick={() => findCard(token)}
            >
              Find Loyalty Card
            </button>
          </div>

          {wallet && (
            <section className="reward">
              <h3>CUSTOMER LOYALTY CARD</h3>

              <div className="amount">
                {wallet.stamps} / 5
              </div>

              <div className="stamps">
                {[1, 2, 3, 4, 5].map(n => (
                  <div
                    className="stamp"
                    key={n}
                    style={{
                      background: wallet.stamps >= n
                        ? '#D4AF37'
                        : undefined,
                      color: wallet.stamps >= n
                        ? '#000'
                        : undefined
                    }}
                  >
                    {wallet.stamps >= n ? '✓' : n}
                  </div>
                ))}
              </div>

              <div style={{ display: 'grid', gap: 12 }}>
                <button
                  disabled={busy}
                  onClick={() =>
                    updateCard('owner_add_stamp')
                  }
                >
                  + Add Rental Stamp
                </button>

                <button
                  disabled={busy || wallet.stamps < 5}
                  onClick={() =>
                    updateCard('owner_redeem_reward')
                  }
                >
                  Redeem ₱500 Reward
                </button>
              </div>
            </section>
          )}

          <button disabled={busy} onClick={logout}>
            Sign Out
          </button>
        </section>
      )}

      {message && (
        <p role="status" style={{ padding: 12 }}>
          {message}
        </p>
      )}

      <footer>POGZ CAR RENTAL · NABUNTURAN</footer>
    </main>
  )
}
