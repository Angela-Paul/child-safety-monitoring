import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function ReportPage() {
  const { token } = useAuth()
  const [report, setReport] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api('/admin/handovers', { token })
      .then(setReport)
      .catch((err) => setError(err.message))
  }, [token])

  if (error) return <p className="message error">{error}</p>
  if (!report) return <p className="message">Loading report...</p>

  const { summary, logs } = report

  return (
    <div className="container">
      <h1>Handover report</h1>

      <div className="row">
        <span className="badge">Total: {summary.total}</span>
        <span className="badge ok">Released: {summary.released}</span>
        <span className="badge bad">Refused: {summary.refused}</span>
      </div>

      {logs.length === 0 ? (
        <p className="message">No handovers recorded yet.</p>
      ) : (
        <table style={{ marginTop: 16 }}>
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