import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function StaffPage() {
  const { token } = useAuth()
  const [children, setChildren] = useState([])
  const [childId, setChildId] = useState('')
  const [code, setCode] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api('/children', { token })
      .then(setChildren)
      .catch((err) => setError(err.message))
  }, [token])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)
    setError(null)
    try {
      const data = await api('/handover/verify', {
        method: 'POST',
        body: { childId: Number(childId), code },
        token,
      })
      setResult(data)
      setCode('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container">
      <form className="form" onSubmit={handleSubmit}>
        <h1>Verify pickup</h1>
        <select value={childId} onChange={(e) => setChildId(e.target.value)} required>
          <option value="">Select the child</option>
          {children.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} (parent: {c.parent.name})
            </option>
          ))}
        </select>
        <input
          placeholder="6-digit pickup code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          maxLength={6}
          inputMode="numeric"
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Checking...' : 'Verify code'}
        </button>
      </form>

      {result && (
        <div className="card" style={{ maxWidth: 420, margin: '16px auto' }}>
          <h3 className="message ok">Code accepted</h3>
          <p>{result.message}</p>
          <p>
            <strong>{result.guardian.name}</strong> ({result.guardian.relationship})
          </p>
          <p>Phone: {result.guardian.phone}</p>
          <p>ID should end in: <strong>{result.guardian.idLast4}</strong></p>
        </div>
      )}

      {error && (
        <div className="card" style={{ maxWidth: 420, margin: '16px auto' }}>
          <h3 className="message error">Do not release the child</h3>
          <p className="message error">{error}</p>
        </div>
      )}
    </div>
  )
}