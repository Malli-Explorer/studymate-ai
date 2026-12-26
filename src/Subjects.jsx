
import SubjectDetails from './SubjectDetails'
import { useState, useEffect } from 'react'
import { supabase } from './supabase'
import './Subjects.css'

const defaultSubjects = [
  'Data Structures',
  'Database Management Systems',
  'Java Programming',
  'Mathematics',
  'Computer Organization'
]

function Subjects() {
  const [subjects, setSubjects] = useState([])
  const [selectedSubject, setSelectedSubject] = useState(null)
  const [newSubject, setNewSubject] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Load subjects from Supabase
  useEffect(() => {
    let active = true

    async function loadSubjects() {
      try {
        setError('')

        const {
          data: { user },
          error: userError
        } = await supabase.auth.getUser()

        if (userError) throw userError
        if (!user) throw new Error('Please log in again.')

        const { data, error: fetchError } = await supabase
          .from('subjects')
          .select('id, name')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true })

        if (fetchError) throw fetchError

        let savedSubjects = data || []

        // Add default subjects for a new student
        if (savedSubjects.length === 0) {
          const { data: insertedData, error: insertError } =
            await supabase
              .from('subjects')
              .insert(
                defaultSubjects.map(name => ({
                  name,
                  user_id: user.id
                }))
              )
              .select('id, name')

          if (insertError) throw insertError

          savedSubjects = insertedData || []
        }

        if (active) {
          setSubjects(savedSubjects)
        }
      } catch (error) {
        console.error('Loading subjects error:', error)

        if (active) {
          setError(error.message || 'Unable to load subjects.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadSubjects()

    return () => {
      active = false
    }
  }, [])

  // Add a new subject permanently
  async function addSubject() {
    const subjectName = newSubject.trim()

    if (!subjectName || saving) return

    if (
      subjects.some(
        subject => subject.name.toLowerCase() === subjectName.toLowerCase()
      )
    ) {
      alert('This subject already exists.')
      return
    }

    try {
      setSaving(true)
      setError('')

      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please log in again.')

      const { data, error: insertError } = await supabase
        .from('subjects')
        .insert({
          name: subjectName,
          user_id: user.id
        })
        .select('id, name')
        .single()

      if (insertError) throw insertError

      setSubjects(previous => [...previous, data])
      setNewSubject('')
    } catch (error) {
      console.error('Add subject error:', error)
      setError(error.message || 'Unable to add subject.')
    } finally {
      setSaving(false)
    }
  }

  // Delete a subject permanently
  async function deleteSubject(id, name) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${name}?`
    )

    if (!confirmed) return

    try {
      setError('')

      const { error: deleteError } = await supabase
        .from('subjects')
        .delete()
        .eq('id', id)

      if (deleteError) throw deleteError

      setSubjects(previous =>
        previous.filter(subject => subject.id !== id)
      )
    } catch (error) {
      console.error('Delete subject error:', error)
      setError(error.message || 'Unable to delete subject.')
    }
  }

  if (loading) {
    return (
      <div className="subjects-page">
        <p>Loading your subjects...</p>
      </div>
    )
  }

  if (selectedSubject) {
    return (
      <SubjectDetails
        subject={selectedSubject}
        onBack={() => setSelectedSubject(null)}
      />
    )
  }

  return (
    <div className="subjects-page">
      <h1>My Subjects 📚</h1>
      <p>Organize your learning in one place.</p>

      {error && (
        <p style={{ color: 'red' }}>
          {error}
        </p>
      )}

      <div className="add-subject">
        <input
          value={newSubject}
          onChange={(e) => setNewSubject(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') addSubject()
          }}
          placeholder="Enter a subject name"
        />

        <button onClick={addSubject} disabled={saving}>
          {saving ? 'Saving...' : '+ Add Subject'}
        </button>
      </div>

      <div className="subjects-grid">
        {subjects.map((subject) => (
          <div className="subject-card" key={subject.id}>
            <div onClick={() => setSelectedSubject(subject.name)}>
              <span>📘</span>
              <h3>{subject.name}</h3>
              <p>Open your study materials</p>
            </div>

            <button
              className="delete-subject"
              onClick={() => deleteSubject(subject.id, subject.name)}
            >
              Delete Subject
            </button>
          </div>
        ))}
      </div>

      {subjects.length === 0 && (
        <p>No subjects available. Add your first subject!</p>
      )}
    </div>
  )
}

export default Subjects
