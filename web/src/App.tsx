import { useState } from 'react';
import { useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi';

import { CircleDetail } from './components/CircleDetail';
import { CircleList, CreateCircle } from './components/Circles';
import { Demo, RealCircle } from './components/Demo';
import { Passport } from './components/Passport';
import { Wallet } from './components/Wallet';
import { CHAIN, DEMOUSD, EXPLORER, QUIETCIRCLE } from './lib/config';
import { errorMessage, short } from './lib/format';

type Tab = 'circles' | 'passport';

export function App() {
  const { address, chainId, isConnected } = useAccount();
  const { connect, connectors, isPending, error } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: switching } = useSwitchChain();
  const [tab, setTab] = useState<Tab>('circles');
  const [openId, setOpenId] = useState<bigint | null>(null);

  const wrongChain = isConnected && chainId !== CHAIN.id;
  const deployed = QUIETCIRCLE && DEMOUSD;

  return (
    <div className="page">
      <header className="top">
        <div className="brand">
          <span className="logo" aria-hidden>
            ◯
          </span>
          <div>
            <h1>QuietCircle</h1>
            <p className="tagline">Save together. Stay private.</p>
          </div>
        </div>
        {isConnected && address ? (
          <div className="account">
            <span className="pill">{short(address)}</span>
            <button className="link" onClick={() => disconnect()}>
              Disconnect
            </button>
          </div>
        ) : (
          <button onClick={() => connectors[0] && connect({ connector: connectors[0] })} disabled={isPending}>
            {isPending ? 'Connecting…' : 'Connect wallet'}
          </button>
        )}
      </header>

      {!isConnected && (
        <>
          <Intro error={error ? errorMessage(error) : undefined} />
          <div className="grid">
            <div className="col-main">
              <Demo />
            </div>
            <aside className="col-side">
              <RealCircle />
              <Privacy />
            </aside>
          </div>
        </>
      )}

      {!deployed && (
        <p className="status error">
          Contract addresses are missing. Copy <code>web/.env.example</code> to <code>web/.env</code> and add the
          addresses from <code>npm run deploy:bscTestnet</code>.
        </p>
      )}

      {wrongChain && (
        <div className="status error">
          QuietCircle runs on {CHAIN.name}.{' '}
          <button onClick={() => switchChain({ chainId: CHAIN.id })} disabled={switching}>
            Switch network
          </button>
        </div>
      )}

      {isConnected && address && !wrongChain && QUIETCIRCLE && DEMOUSD && (
        <>
          <nav className="tabs">
            <button
              className={tab === 'circles' ? 'active' : ''}
              onClick={() => {
                setTab('circles');
                setOpenId(null);
              }}
            >
              Circles
            </button>
            <button className={tab === 'passport' ? 'active' : ''} onClick={() => setTab('passport')}>
              Credit Passport
            </button>
          </nav>
          <main className="grid">
            <div className="col-main">
              {tab === 'circles' &&
                (openId === null ? (
                  <>
                    <CircleList circle={QUIETCIRCLE} account={address} onOpen={setOpenId} />
                    <CreateCircle circle={QUIETCIRCLE} account={address} onCreated={() => undefined} />
                  </>
                ) : (
                  <CircleDetail circle={QUIETCIRCLE} account={address} id={openId} onBack={() => setOpenId(null)} />
                ))}
              {tab === 'passport' && <Passport circle={QUIETCIRCLE} account={address} />}
            </div>
            <aside className="col-side">
              <Wallet account={address} token={DEMOUSD} circle={QUIETCIRCLE} />
              <Privacy />
            </aside>
          </main>
        </>
      )}

      <footer className="foot muted small">
        Testnet demo on {CHAIN.name} · encrypted with Zama FHE ·{' '}
        {QUIETCIRCLE && (
          <a href={`${EXPLORER}/address/${QUIETCIRCLE}`} target="_blank" rel="noreferrer">
            contract
          </a>
        )}
      </footer>
    </div>
  );
}

function Intro({ error }: { error?: string }) {
  return (
    <section className="intro">
      <h2>The savings circle your community already trusts, without the trust problem.</h2>
      <p>
        Ajo, esusu, tanda, chit fund, hui: each round everyone pays in, one person takes the pot. QuietCircle runs the
        circle on BNB Chain: the organizer is paid last, and anyone who skips or short-pays before their turn gets no
        pot, so the payments go back to the members who paid. It keeps everything private with fully homomorphic
        encryption: amounts, short payments and payouts stay encrypted.
      </p>
      <ul className="how">
        <li>
          <strong>Pay in privately.</strong> The contract checks your encrypted payment without seeing it.
        </li>
        <li>
          <strong>Get the pot.</strong> Each round, the encrypted pot goes to the next member.
        </li>
        <li>
          <strong>Carry your record.</strong> Your on-time history stays encrypted. Prove &ldquo;never missed a
          payment&rdquo; to a new circle with one yes/no, nothing more.
        </li>
      </ul>
      <p className="muted small">
        Play a circle below without a wallet, or connect one (for example MetaMask) on BNB Smart Chain testnet to use the
        real app.
      </p>
      {error && <p className="status error">{error}</p>}
    </section>
  );
}

function Privacy() {
  return (
    <section className="card privacy">
      <h2>What stays private</h2>
      <ul>
        <li>🔒 Contribution amount: members only</li>
        <li>🔒 The pot and your payout: you only</li>
        <li>🔒 Whether your payment was short: you only</li>
        <li>🔒 What is left of your deposit: you only</li>
        <li>🔒 Your on-time count: you only</li>
        <li>👁 Public: member addresses, payout order, timing, and who pressed Contribute</li>
      </ul>
    </section>
  );
}
