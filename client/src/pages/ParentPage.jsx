import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'

function ChildCard({ child, token, onChanged }) {
  const [guardian, setGuardian] = useState({
    name: '',
    phone: '',
    relationship: '',
    idLast4: '',
  })
  const [guardianId, setGuardianId] = useState('')
  const [issued, setIssued] = useState(null)
  const [error, setError] = useState(null)

  const handleChange = (e) =>
    setGuardian({ ...guardian, [e.target.name]: e.target.value })

  const addGuardian = async (e) => {
    e.preventDefault()
    setError(null)
    try {
      await api(`/children/${child.id}/guardians`, {
        method: 'POST',
        body: guardian,
        token,
      })
      setGuardian({ name: '', phone: '', relationship: '', idLast4: '' })
      onChanged()
    } catch (err) {
      setError(err.message)
    }
  }

  const createCode = async () => {
    setError(null)
    setIssued(null)
    try {
      const data = await api('/pickup-codes', {
        method: 'POST',
        body: { childId: child.id, guardianId: Number(guardianId) },
        token,
      })
      setIssued(data)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="card">
      <h3>{child.name}</h3>

      <h4>Approved guardians</h4>
      {child.guardians.length === 0 && (
        <p className="message">No guardians yet. Add one below.</p>
      )}
      {child.guardians.map((g) => (
        <p key={g.id}>
          {g.name} ({g.relationship}) · {g.phone} · ID ending {g.idLast4}
        </p>
      ))}

      <form className="row" onSubmit={addGuardian}>
        <input name="name" placeholder="Guardian name" value={guardian.name} onChange={handleChange} required />
        <input name="phone" placeholder="Phone" value={guardian.phone} onChange={handleChange} required />
        <input name="relationship" placeholder="Relationship" value={guardian.relationship} onChange={handleChange} required />
        <input name="idLast4" placeholder="ID last 4 digits" maxLength={4} value={guardian.idLast4} onChange={handleChange} required />
        <button type="submit">Add guardian</button>
      </form>

      {child.guardians.length > 0 && (
        <>
          <h4>Create a pickup code</h4>
          <div className="row">
            <select value={guardianId} onChange={(e) => setGuardianId(e.target.value)}>
              <option value="">Who is collecting?</option>
              {child.guardians.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.relationship})
                </option>
              ))}
            </select>
            <button type="button" onClick={createCode} disabled={!guardianId}>
              Generate code
            </button>
          </div>
        </>
      )}

      {issued && (
        <div>
          <div className="code-box">{issued.code}</div>
          <p className="message ok">
            Share this code with {issued.guardian.name}. It works once and
            expires at {new Date(issued.expiresAt).toLocaleTimeString()}.
          </p>
        </div>
      )}

      {error && <p className="message error">{error}</p>}
    </div>
  )
}

export default function ParentPage() {
  const { token } = useAuth()
  const [children, setChildren] = useState([])
  const [logs, setLogs] = useState([])
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    try {
      const [kids, history] = await Promise.all([
        api('/children/mine', { token }),
        api('/handover/mine', { token }),
      ])
      setChildren(kids)
      setLogs(history)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  const addChild = async (e) => {
    e.preventDefault()
    try {
      await api('/children', { method: 'POST', body: { name }, token })
      setName('')
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="container">
      <h1>My children</h1>

      <form className="row" onSubmit={addChild}>
        <input placeholder="Child's name" value={name} onChange={(e) => setName(e.target.value)} required />
        <button type="submit">Add child</button>
      </form>

      {loading && <p className="message">Loading...</p>}
      {error && <p className="message error">{error}</p>}
      {!loading && children.length === 0 && (
        <p className="message">No children yet. Add your first child above.</p>
      )}

      <div style={{ marginTop: 16 }}>
        {children.map((c) => (
          <ChildCard key={c.id} child={c} token={token} onChanged={load} />
        ))}
      </div>

      <h2>Pickup history</h2>
      {logs.length === 0 ? (
        <p className="message">No pickups recorded yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>Child</th>
              <th>Guardian</th>
              <th>Staff</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td>{new Date(l.createdAt).toLocaleString()}</td>
                <td>{l.child.name}</td>
                <td>{l.guardian ? l.guardian.name : '-'}</td>
                <td>{l.staff.name}</td>
                <td>
                  <span className={l.outcome === 'RELEASED' ? 'badge ok' : 'badge bad'}>
                    {l.outcome === 'RELEASED' ? 'Released' : `Refused: ${l.reason}`}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}