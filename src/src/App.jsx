import { useState } from 'react'

export default function App() {
  const [page, setPage] = useState('home')

  return (
    <main className="app">
      <header className="header">
        <h1>POGZ</h1>
        <span>CAR RENTAL LOYALTY</span>
      </header>

      <section className="hero">
        <p className="eyebrow">DRIVE MORE. EARN MORE.</p>
        <h2>Your loyalty deserves rewards.</h2>
        <p>Earn one stamp for every completed car rental.</p>
        <button onClick={() => setPage('register')}>
          Get Your Loyalty Card
        </button>
      </section>

      <section className="reward">
        <h3>YOUR NEXT REWARD</h3>
        <div className="amount">₱500 OFF</div>
        <p>Collect 5 stamps from completed rentals.</p>
        <div className="stamps">
          {[1, 2, 3, 4, 5].map(n => (
            <div className="stamp" key={n}>{n}</div>
          ))}
        </div>
      </section>

      {page === 'register' && (
        <section className="register">
          <h2>Get Your Loyalty Card</h2>
          <p>Customer registration will be connected to Supabase next.</p>
          <button onClick={() => setPage('home')}>Back</button>
        </section>
      )}

      <footer>POGZ CAR RENTAL · NABUNTURAN</footer>
    </main>
  )
}
