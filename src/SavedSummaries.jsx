
import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { supabase } from './supabase'

function SavedSummaries() {
  const [summaries, setSummaries] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedSummary, setSelectedSummary] = useState(null)

  useEffect(() => {
    loadSummaries()
  }, [])

  async function loadSummaries() {
    setLoading(true)

    try {
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError || !user) {
        throw new Error('Please log in first.')
      }

      const { data, error } = await supabase
        .from('saved_summaries')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error

      setSummaries(data || [])
    } catch (error) {
      console.error('Loading summaries error:', error)
      alert(error.message)
    } finally {
      setLoading(false)
    }
  }

  async function deleteSummary(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this summary?'
    )

    if (!confirmed) return

    const { error } = await supabase
      .from('saved_summaries')
      .delete()
      .eq('id', id)

    if (error) {
      alert(error.message)
      return
    }

    setSummaries(previous =>
      previous.filter(item => item.id !== id)
    )

    if (selectedSummary?.id === id) {
      setSelectedSummary(null)
    }
  }

  return (
    <div className="saved-summaries">

      <h2>📚 My Saved Summaries</h2>

      <p>
        All your saved AI study summaries in one place.
      </p>

      {loading ? (
        <p>Loading your summaries...</p>
      ) : summaries.length === 0 ? (
        <p>
          No saved summaries yet. Generate and save a
          summary from one of your study documents.
        </p>
      ) : (
        summaries.map(item => (
          <div className="resource-item" key={item.id}>

            <h3>{item.document_name}</h3>

            <p>Subject: {item.subject}</p>

            <p>
              Saved on:{' '}
              {new Date(item.created_at).toLocaleDateString()}
            </p>

            <button
              onClick={() => setSelectedSummary(item)}
            >
              📖 Read Summary
            </button>

            <button
              onClick={() => deleteSummary(item.id)}
            >
              🗑️ Delete
            </button>

          </div>
        ))
      )}

      {selectedSummary && (
        <div className="detail-card">

          <h2>{selectedSummary.document_name}</h2>

          <p>Subject: {selectedSummary.subject}</p>

          <ReactMarkdown>
            {selectedSummary.summary.replace(
              /\\([*_#`])/g,
              '$1'
            )}
          </ReactMarkdown>

          <button
            onClick={() => setSelectedSummary(null)}
          >
            ✖ Close Summary
          </button>

        </div>
      )}

    </div>
  )
}

export default SavedSummaries
