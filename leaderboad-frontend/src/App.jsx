import { useCallback, useEffect, useState } from 'react'
import './App.css'

const API_BASE = import.meta.env.VITE_API_URL || '/api'

async function request(path, options) {
  const response = await fetch(`${API_BASE}${path}`, options)
  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(payload.error || 'Could not reach the leaderboard server.')
  }

  return payload
}

function App() {
  const [leaders, setLeaders] = useState([])
  const [loading, setLoading] = useState(true)
  const [connected, setConnected] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [form, setForm] = useState({ id: '', score: '1' })
  const [rankUserId, setRankUserId] = useState('')
  const [rankResult, setRankResult] = useState(null)
  const [busyAction, setBusyAction] = useState('')
  const [lastUpdatedUserId, setLastUpdatedUserId] = useState('')

  const loadLeaderboard = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) {
      setLoading(true)
    }

    try {
      const data = await request('/leaderboard')
      setLeaders(data.leaderboard)
      setConnected(true)
      setError('')
    } catch (requestError) {
      setConnected(false)
      setError(requestError.message)
    } finally {
      if (!quiet) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const initialLoadTimer = window.setTimeout(
      () => loadLeaderboard(),
      0,
    )
    const refreshTimer = window.setInterval(
      () => loadLeaderboard({ quiet: true }),
      3000,
    )

    return () => {
      window.clearTimeout(initialLoadTimer)
      window.clearInterval(refreshTimer)
    }
  }, [loadLeaderboard])

  useEffect(() => {
    if (!notice) {
      return undefined
    }

    const noticeTimer = window.setTimeout(() => {
      setNotice('')
      setLastUpdatedUserId('')
    }, 3000)

    return () => window.clearTimeout(noticeTimer)
  }, [notice])

  async function handleScoreSubmit(event) {
    event.preventDefault()
    const id = form.id.trim()
    const score = Number(form.score)

    if (!id || !Number.isFinite(score)) {
      setError('Enter a player name and a valid score change.')
      return
    }

    setBusyAction('score')
    setNotice('')
    try {
      await request('/leaderboard/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, score }),
      })
      setNotice(`${id}'s score changed by ${score > 0 ? '+' : ''}${score}.`)
      setForm({ id: '', score: '1' })
      await loadLeaderboard({ quiet: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyAction('')
    }
  }

  async function addPoint(userId) {
    setBusyAction(userId)
    setNotice('')
    try {
      const updatedPlayer = await request(`/post/${encodeURIComponent(userId)}/view`, {
        method: 'POST',
      })
      setLastUpdatedUserId(updatedPlayer.userId)
      setNotice(
        `${updatedPlayer.userId} earned 1 point and is now rank #${updatedPlayer.rank}.`,
      )
      await loadLeaderboard({ quiet: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyAction('')
    }
  }

  async function findRank(event) {
    event.preventDefault()
    const id = rankUserId.trim()

    if (!id) {
      setError('Enter a player name to find their rank.')
      return
    }

    setBusyAction('rank')
    try {
      const result = await request(`/leaderboard/${encodeURIComponent(id)}/rank`)
      setRankResult(result)
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyAction('')
    }
  }

  async function resetLeaderboard() {
    const confirmed = window.confirm('Reset all leaderboard scores? This cannot be undone.')

    if (!confirmed) {
      return
    }

    setBusyAction('reset')
    setNotice('')
    try {
      const result = await request('/leaderboard/reset', {
        method: 'POST',
      })
      setLeaders([])
      setRankResult(null)
      setLastUpdatedUserId('')
      setNotice(result.message)
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyAction('')
    }
  }

  return (
    <main className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">Competition Center</p>
          <h1>Live Leaderboard</h1>
          <p className="subtitle">
            Track the top performers and award points as the action happens.
          </p>
        </div>
        <div className={`connection ${connected ? 'online' : 'offline'}`}>
          <span className="pulse" />
          {connected ? 'Live updates on' : 'Server offline'}
        </div>
      </header>

      <section className="dashboard">
        <section className="panel board">
          <div className="panel-heading">
            <div>
              <p className="label">Top 10</p>
              <h2>Rankings</h2>
            </div>
            <div className="board-actions">
              <button
                className="danger-button"
                onClick={resetLeaderboard}
                disabled={busyAction === 'reset' || leaders.length === 0}
                type="button"
              >
                {busyAction === 'reset' ? 'Resetting...' : 'Reset'}
              </button>
              <button
                className="ghost-button"
                onClick={() => loadLeaderboard()}
                disabled={loading}
                type="button"
              >
                Refresh
              </button>
            </div>
          </div>

          {loading ? (
            <p className="empty">Loading scores...</p>
          ) : leaders.length === 0 ? (
            <p className="empty">No scores yet. Add the first player to begin.</p>
          ) : (
            <ol className="leaders">
              {leaders.map((leader) => (
                <li
                  className={`leader rank-${leader.rank} ${
                    leader.userId === lastUpdatedUserId ? 'just-updated' : ''
                  }`}
                  key={leader.userId}
                >
                  <span className="rank">#{leader.rank}</span>
                  <span className="avatar">{leader.userId.charAt(0).toUpperCase()}</span>
                  <span className="player">{leader.userId}</span>
                  <strong className="score">{leader.score.toLocaleString()}</strong>
                  <button
                    className="point-button"
                    disabled={busyAction === leader.userId}
                    onClick={() => addPoint(leader.userId)}
                    type="button"
                  >
                    +1
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>

        <aside className="controls">
          <form className="panel form-panel" onSubmit={handleScoreSubmit}>
            <p className="label">Score Keeper</p>
            <h2>Update score</h2>
            <label htmlFor="player-name">Player name</label>
            <input
              id="player-name"
              onChange={(event) => setForm({ ...form, id: event.target.value })}
              placeholder="e.g. Asha"
              value={form.id}
            />
            <label htmlFor="score-change">Points to add</label>
            <input
              id="score-change"
              onChange={(event) => setForm({ ...form, score: event.target.value })}
              type="number"
              value={form.score}
            />
            <button className="primary-button" disabled={busyAction === 'score'}>
              {busyAction === 'score' ? 'Updating...' : 'Submit points'}
            </button>
          </form>

          <form className="panel form-panel lookup" onSubmit={findRank}>
            <p className="label">Player Search</p>
            <h2>Find a rank</h2>
            <div className="search-row">
              <input
                aria-label="Player name to search"
                onChange={(event) => setRankUserId(event.target.value)}
                placeholder="Player name"
                value={rankUserId}
              />
              <button className="ghost-button" disabled={busyAction === 'rank'}>
                Find
              </button>
            </div>
            {rankResult && (
              <div className="rank-result">
                <strong>{rankResult.userId}</strong>
                {rankResult.rank === null ? (
                  <span>Not ranked yet</span>
                ) : (
                  <span>
                    Rank #{rankResult.rank} with {rankResult.score} points
                  </span>
                )}
              </div>
            )}
          </form>
        </aside>
      </section>

      {(error || notice) && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {error || notice}
        </div>
      )}
    </main>
  )
}

export default App
