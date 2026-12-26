import { API_BASE_URL } from './api'
import mammoth from 'mammoth'
import { useState, useEffect } from 'react'
import './SubjectDetails.css'
import { supabase } from './supabase'
import * as pdfjsLib from 'pdfjs-dist'
import ReactMarkdown from 'react-markdown'
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

// IMPORTANT QUESTIONS SECTION
function ResourceSection({ subject }) {
  const [items, setItems] = useState([])
  const [text, setText] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true

    async function loadQuestions() {
      try {
        const {
          data: { user },
          error: userError
        } = await supabase.auth.getUser()

        if (userError) throw userError
        if (!user) throw new Error('Please log in again.')

        const { data, error } = await supabase
          .from('important_questions')
          .select('*')
          .eq('user_id', user.id)
          .eq('subject_name', subject)
          .order('created_at', { ascending: false })

        if (error) throw error

        if (active) setItems(data || [])
      } catch (error) {
        console.error('Loading questions error:', error)
        if (active) alert(`Unable to load questions: ${error.message}`)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadQuestions()

    return () => {
      active = false
    }
  }, [subject])

  async function saveItem() {
    const question = text.trim()

    if (!question || saving) {
      if (!question) alert('Please enter a question.')
      return
    }

    try {
      setSaving(true)

      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please log in again.')

      if (editingId) {
        const { data, error } = await supabase
          .from('important_questions')
          .update({ question })
          .eq('id', editingId)
          .eq('user_id', user.id)
          .select()
          .single()

        if (error) throw error

        setItems(previous =>
          previous.map(item =>
            item.id === editingId ? data : item
          )
        )
      } else {
        const { data, error } = await supabase
          .from('important_questions')
          .insert({
            user_id: user.id,
            subject_name: subject,
            question
          })
          .select()
          .single()

        if (error) throw error

        setItems(previous => [data, ...previous])
      }

      setText('')
      setEditingId(null)
    } catch (error) {
      console.error('Save question error:', error)
      alert(`Unable to save question: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  function editItem(item) {
    setText(item.question)
    setEditingId(item.id)
  }

  function cancelEdit() {
    setText('')
    setEditingId(null)
  }

  async function deleteItem(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this question?'
    )

    if (!confirmed) return

    try {
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please log in again.')

      const { error } = await supabase
        .from('important_questions')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id)

      if (error) throw error

      setItems(previous =>
        previous.filter(item => item.id !== id)
      )

      if (editingId === id) cancelEdit()
    } catch (error) {
      console.error('Delete question error:', error)
      alert(`Unable to delete question: ${error.message}`)
    }
  }

  return (
    <div className="detail-card">
      <h3>⭐ Important Questions</h3>

      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="Enter an important exam question..."
      />

      <button onClick={saveItem} disabled={saving}>
        {saving
          ? 'Saving...'
          : editingId
            ? 'Save Changes'
            : '+ Add Question'}
      </button>

      {editingId && (
        <button onClick={cancelEdit}>
          Cancel Edit
        </button>
      )}

      {loading && <p>Loading your questions...</p>}

      {!loading && items.length === 0 && (
        <p>No important questions added yet.</p>
      )}

      {items.map(item => (
        <div className="resource-item" key={item.id}>
          <p>{item.question}</p>

          <div>
            <button onClick={() => editItem(item)}>
              Edit
            </button>

            <button onClick={() => deleteItem(item.id)}>
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

// NOTES SECTION
function NotesSection({ subject }) {
  const [notes, setNotes] = useState([])
  const [noteTitle, setNoteTitle] = useState('')
  const [noteContent, setNoteContent] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true

    async function loadNotes() {
      try {
        const {
          data: { user },
          error: userError
        } = await supabase.auth.getUser()

        if (userError) throw userError
        if (!user) throw new Error('Please log in again.')

        const { data, error } = await supabase
          .from('subject_notes')
          .select('*')
          .eq('user_id', user.id)
          .eq('subject_name', subject)
          .order('created_at', { ascending: false })

        if (error) throw error

        if (active) setNotes(data || [])
      } catch (error) {
        console.error('Loading notes error:', error)
        if (active) alert(`Unable to load notes: ${error.message}`)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadNotes()

    return () => {
      active = false
    }
  }, [subject])

  async function saveNote() {
    const title = noteTitle.trim()
    const content = noteContent.trim()

    if (!title || !content || saving) {
      if (!title || !content) {
        alert('Please enter both a title and note content.')
      }
      return
    }

    try {
      setSaving(true)

      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please log in again.')

      if (editingId) {
        const { data, error } = await supabase
          .from('subject_notes')
          .update({
            note_title: title,
            note_content: content
          })
          .eq('id', editingId)
          .eq('user_id', user.id)
          .select()
          .single()

        if (error) throw error

        setNotes(previous =>
          previous.map(note =>
            note.id === editingId ? data : note
          )
        )
      } else {
        const { data, error } = await supabase
          .from('subject_notes')
          .insert({
            user_id: user.id,
            subject_name: subject,
            note_title: title,
            note_content: content
          })
          .select()
          .single()

        if (error) throw error

        setNotes(previous => [data, ...previous])
      }

      setNoteTitle('')
      setNoteContent('')
      setEditingId(null)
    } catch (error) {
      console.error('Save note error:', error)
      alert(`Unable to save note: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  function editNote(note) {
    setNoteTitle(note.note_title)
    setNoteContent(note.note_content)
    setEditingId(note.id)
  }

  function cancelEdit() {
    setEditingId(null)
    setNoteTitle('')
    setNoteContent('')
  }

  async function deleteNote(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this note?'
    )

    if (!confirmed) return

    try {
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please log in again.')

      const { error } = await supabase
        .from('subject_notes')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id)

      if (error) throw error

      setNotes(previous =>
        previous.filter(note => note.id !== id)
      )

      if (editingId === id) cancelEdit()
    } catch (error) {
      console.error('Delete note error:', error)
      alert(`Unable to delete note: ${error.message}`)
    }
  }

  return (
    <div className="detail-card">
      <h3>📝 Notes</h3>

      <input
        type="text"
        value={noteTitle}
        onChange={e => setNoteTitle(e.target.value)}
        placeholder="Enter note title"
      />

      <textarea
        value={noteContent}
        onChange={e => setNoteContent(e.target.value)}
        placeholder="Write your study notes here..."
      />

      <button onClick={saveNote} disabled={saving}>
        {saving
          ? 'Saving...'
          : editingId
            ? 'Save Changes'
            : '+ Add Note'}
      </button>

      {editingId && (
        <button onClick={cancelEdit}>
          Cancel Edit
        </button>
      )}

      {loading && <p>Loading your notes...</p>}

      {!loading && notes.length === 0 && (
        <p>No notes added yet.</p>
      )}

      {notes.map(note => (
        <div className="resource-item" key={note.id}>
          <h4>{note.note_title}</h4>
          <p>{note.note_content}</p>

          <div>
            <button onClick={() => editNote(note)}>
              Edit
            </button>

            <button onClick={() => deleteNote(note.id)}>
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
function createFileId() {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID()
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}
// MAIN SUBJECT DETAILS COMPONENT
function SubjectDetails({ subject, onBack }) {
  const [chapters, setChapters] = useState([])
  const [newChapter, setNewChapter] = useState('')
  const [chaptersLoading, setChaptersLoading] = useState(true)
  const [chapterSaving, setChapterSaving] = useState(false)

  const [materials, setMaterials] = useState([])
  const [previewContent, setPreviewContent] = useState('')
  const [previewName, setPreviewName] = useState('')
  const [pdfUrl, setPdfUrl] = useState('')
  const [materialsLoading, setMaterialsLoading] = useState(true)

  // AI states
  const [materialText, setMaterialText] = useState('')
  const [materialQuestion, setMaterialQuestion] = useState('')
  const [materialAnswer, setMaterialAnswer] = useState('')
  const [askingMaterial, setAskingMaterial] = useState(false)
  const [materialSummary, setMaterialSummary] = useState('')
  const [generatingSummary, setGeneratingSummary] = useState(false)
  // LOAD CHAPTERS
  useEffect(() => {
    let active = true

    async function loadChapters() {
      try {
        const {
          data: { user },
          error: userError
        } = await supabase.auth.getUser()

        if (userError) throw userError
        if (!user) throw new Error('Please log in again.')

        const { data, error } = await supabase
          .from('chapters')
          .select('id, chapter_name')
          .eq('user_id', user.id)
          .eq('subject_name', subject)
          .order('created_at', { ascending: true })

        if (error) throw error

        if (active) setChapters(data || [])
      } catch (error) {
        console.error('Loading chapters error:', error)
      } finally {
        if (active) setChaptersLoading(false)
      }
    }

    loadChapters()

    return () => {
      active = false
    }
  }, [subject])

  // LOAD STUDY MATERIALS
  useEffect(() => {
    let active = true

    async function loadMaterials() {
      try {
        const {
          data: { user },
          error: userError
        } = await supabase.auth.getUser()

        if (userError) throw userError
        if (!user) throw new Error('Please log in again.')

        const { data, error } = await supabase
          .from('study_materials')
          .select('*')
          .eq('user_id', user.id)
          .eq('subject_name', subject)
          .order('created_at', { ascending: false })

        if (error) throw error

        const loadedMaterials = await Promise.all(
          (data || []).map(async item => {
            const { data: fileData, error: fileError } =
              await supabase.storage
                .from('study-materials')
                .download(item.storage_path)

            if (fileError) throw fileError

            const file = new File(
              [fileData],
              item.file_name,
              { type: fileData.type }
            )

            return {
              id: item.id,
              name: item.file_name,
              file,
              storage_path: item.storage_path
            }
          })
        )

        if (active) setMaterials(loadedMaterials)
      } catch (error) {
        console.error('Loading materials error:', error)
      } finally {
        if (active) setMaterialsLoading(false)
      }
    }

    loadMaterials()

    return () => {
      active = false
    }
  }, [subject])

  // ADD CHAPTER
  async function addChapter() {
    const chapterName = newChapter.trim()

    if (!chapterName || chapterSaving) return

    if (
      chapters.some(
        chapter =>
          chapter.chapter_name.toLowerCase() ===
          chapterName.toLowerCase()
      )
    ) {
      alert('This chapter already exists.')
      return
    }

    try {
      setChapterSaving(true)

      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please log in again.')

      const { data, error } = await supabase
        .from('chapters')
        .insert({
          user_id: user.id,
          subject_name: subject,
          chapter_name: chapterName
        })
        .select('id, chapter_name')
        .single()

      if (error) throw error

      setChapters(previous => [...previous, data])
      setNewChapter('')
    } catch (error) {
      console.error('Add chapter error:', error)
      alert(`Unable to add chapter: ${error.message}`)
    } finally {
      setChapterSaving(false)
    }
  }

  // DELETE CHAPTER
  async function deleteChapter(id, chapterName) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${chapterName}?`
    )

    if (!confirmed) return

    try {
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please log in again.')

      const { error } = await supabase
        .from('chapters')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id)

      if (error) throw error

      setChapters(previous =>
        previous.filter(chapter => chapter.id !== id)
      )
    } catch (error) {
      console.error('Delete chapter error:', error)
      alert(`Unable to delete chapter: ${error.message}`)
    }
  }

  // UPLOAD FILES
  async function handleFileUpload(event) {
    const files = Array.from(event.target.files)
    event.target.value = ''

    try {
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please log in again.')

      for (const file of files) {
        const filePath = `${user.id}/${createFileId()}`

        const { error: uploadError } = await supabase.storage
          .from('study-materials')
          .upload(filePath, file)

        if (uploadError) throw uploadError

        const { data, error: insertError } = await supabase
          .from('study_materials')
          .insert({
            user_id: user.id,
            subject_name: subject,
            file_name: file.name,
            storage_path: filePath
          })
          .select()
          .single()

        if (insertError) {
          await supabase.storage
            .from('study-materials')
            .remove([filePath])

          throw insertError
        }

        setMaterials(previous => [
          {
            id: data.id,
            name: data.file_name,
            file,
            storage_path: data.storage_path
          },
          ...previous
        ])
      }
    } catch (error) {
      console.error('File upload error:', error)
      alert(`Upload failed: ${error.message}`)
    }
  }

  // DELETE MATERIAL
  async function deleteMaterial(id) {
    const item = materials.find(
      material => material.id === id
    )

    if (!item) return

    const confirmed = window.confirm(
      `Are you sure you want to delete ${item.name}?`
    )

    if (!confirmed) return

    try {
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please log in again.')

      const { error: storageError } = await supabase.storage
        .from('study-materials')
        .remove([item.storage_path])

      if (storageError) throw storageError

      const { error: databaseError } = await supabase
        .from('study_materials')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id)

      if (databaseError) throw databaseError

      setMaterials(previous =>
        previous.filter(material => material.id !== id)
      )

      if (previewName === item.name) {
        closePreview()
      }
    } catch (error) {
      console.error('Delete error:', error)
      alert(`Delete failed: ${error.message}`)
    }
  }

  // CLOSE DOCUMENT PREVIEW
  function closePreview() {
  if (pdfUrl) {
    URL.revokeObjectURL(pdfUrl)
  }

  setPdfUrl('')
  setPreviewContent('')
  setPreviewName('')
  setMaterialText('')
  setMaterialQuestion('')
  setMaterialAnswer('')
}

  // VIEW PDF AND DOCX
  async function viewMaterial(item) {
    setPreviewName(item.name)
    setPreviewContent('Loading document...')
    setMaterialText('')
    setMaterialQuestion('')
    setMaterialAnswer('')

    try {
      const fileName = item.name.toLowerCase()

      if (fileName.endsWith('.pdf')) {
  const url = URL.createObjectURL(item.file)

  setPdfUrl(url)

  const arrayBuffer = await item.file.arrayBuffer()

  const pdf = await pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer)
  }).promise

  let fullText = ''

  for (
    let pageNumber = 1;
    pageNumber <= pdf.numPages;
    pageNumber++
  ) {
    const page = await pdf.getPage(pageNumber)
    const textContent = await page.getTextContent()

    const pageText = textContent.items
      .map(item => item.str)
      .join(' ')

    fullText += `\n\n--- Page ${pageNumber} ---\n\n${pageText}`
  }

  setPreviewContent('PDF loaded successfully.')

  setMaterialText(fullText)
  return
}

      if (fileName.endsWith('.docx')) {
        const arrayBuffer = await item.file.arrayBuffer()

        const result = await mammoth.convertToHtml({
          arrayBuffer
        })

        const rawText = await mammoth.extractRawText({
          arrayBuffer
        })

        setPreviewContent(
          result.value || 'This document has no readable text.'
        )

        setMaterialText(rawText.value || '')
        return
      }

      setPreviewContent(
        'Preview is currently available for PDF and DOCX files.'
      )
    } catch (error) {
      console.error('Document preview error:', error)
      setPreviewContent('Unable to preview this document.')
    }
  }

  // ASK AI FROM DOCUMENT
  async function askMaterialQuestion() {
    if (!materialQuestion.trim()) {
      alert('Please enter your question.')
      return
    }

    if (!materialText.trim()) {
      alert('This document has no readable text.')
      return
    }

    if (askingMaterial) return

    try {
      setAskingMaterial(true)
      setMaterialAnswer('')

      const response = await fetch(
       `${API_BASE_URL}/ask-material` ,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            subject,
            question: materialQuestion,
            material_text: materialText
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail || 'Unable to get an AI answer.'
        )
      }

      setMaterialAnswer(
        data.answer || 'No answer received.'
      )
    } catch (error) {
      console.error('Document AI error:', error)

      setMaterialAnswer(
        `Sorry! ${error.message}. Please check whether your backend is running.`
      )
    } finally {
      setAskingMaterial(false)
    }
  }
  async function generateMaterialSummary() {
  if (!materialText.trim()) {
    alert('No readable study material found.')
    return
  }

  setGeneratingSummary(true)
  setMaterialSummary('')

  try {
    const response = await fetch(
      `${API_BASE_URL}/summarize-material`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          subject: subject,
          material_text: materialText
        })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Summary generation failed.')
    }

    setMaterialSummary(data.summary)

  } catch (error) {
    console.error('Summary error:', error)
    alert(error.message || 'Unable to generate summary.')
  } finally {
    setGeneratingSummary(false)
  }
}
async function saveMaterialSummary() {
  if (!materialSummary.trim()) {
    alert('Please generate a summary first.')
    return
  }

  try {
    const {
      data: { user },
      error: userError
    } = await supabase.auth.getUser()

    if (userError || !user) {
      throw new Error('Please log in first.')
    }

    const { error } = await supabase
      .from('saved_summaries')
      .insert({
        user_id: user.id,
        subject: subject,
        document_name: previewName,
        summary: materialSummary
      })

    if (error) {
      throw error
    }

    alert('Summary saved successfully!')

  } catch (error) {
    console.error('Save summary error:', error)
    alert(error.message || 'Unable to save summary.')
  }
}

  return (
    <div className="subject-details">
      <button onClick={onBack}>
        ← Back to Subjects
      </button>

      <h1>📚 {subject}</h1>
      <p>Manage your learning materials here.</p>

      {/* CHAPTERS */}
      <div className="detail-card">
        <h3>📖 Chapters</h3>

        <div className="chapter-input">
          <input
            value={newChapter}
            onChange={e => setNewChapter(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') addChapter()
            }}
            placeholder="Enter chapter name"
          />

          <button
            onClick={addChapter}
            disabled={chapterSaving}
          >
            {chapterSaving ? 'Saving...' : '+ Add Chapter'}
          </button>
        </div>

        {chaptersLoading && (
          <p>Loading your chapters...</p>
        )}

        {!chaptersLoading && chapters.length === 0 && (
          <p>No chapters added yet.</p>
        )}

        {chapters.map(chapter => (
          <div className="chapter-item" key={chapter.id}>
            <span>📘 {chapter.chapter_name}</span>

            <button
              onClick={() =>
                deleteChapter(chapter.id, chapter.chapter_name)
              }
            >
              Delete
            </button>
          </div>
        ))}
      </div>

      {/* STUDY MATERIALS */}
      <div className="detail-card">
        <h3>📂 Study Materials</h3>
        <p>Upload your notes, PDFs and question papers.</p>

        <input
          type="file"
          multiple
          accept=".pdf,.docx,.jpg,.jpeg,.png"
          onChange={handleFileUpload}
        />

        {materialsLoading && (
          <p>Loading your saved materials...</p>
        )}

        {!materialsLoading && materials.length === 0 && (
          <p>No study materials uploaded yet.</p>
        )}

        {materials.map(item => (
          <div className="resource-item" key={item.id}>
            <p>📄 {item.name}</p>

            <div>
              <button onClick={() => viewMaterial(item)}>
                👁️ View File
              </button>

              <button onClick={() => deleteMaterial(item.id)}>
                Delete
              </button>
            </div>
          </div>
        ))}

       
        {/* DOCUMENT PREVIEW */}
        {previewContent && (
          <div className="document-preview">
            <h3>📄 {previewName}</h3>

            <button onClick={closePreview}>
              ✖ Close Preview
            </button>

            {previewName.toLowerCase().endsWith('.pdf') && pdfUrl ? (
  <a
  href={pdfUrl}
  target="_blank"
  rel="noopener noreferrer"
>
  📄 Open PDF in New Tab
</a>
) : previewName.toLowerCase().endsWith('.docx') ? (
  <div
    className="document-content"
    dangerouslySetInnerHTML={{
      __html: previewContent
    }}
  />
) : null}

            {/* AI DOCUMENT QUESTION SECTION */}
            {materialText.trim() && (
              <div className="detail-card">
                <div className="detail-card">
  <h3>📚 AI Document Summary</h3>

  <p>
    Generate exam-oriented notes from your uploaded study material.
  </p>

  <button
    onClick={generateMaterialSummary}
    disabled={generatingSummary || !materialText.trim()}
  >
    {generatingSummary
      ? 'Generating Summary...'
      : '✨ Generate Summary'}
  </button>

  {materialSummary && (
  <div className="resource-item">
    <h4>📖 Your Study Summary</h4>

    <ReactMarkdown>
      {materialSummary.replace(/\\([*_#`])/g, '$1')}
    </ReactMarkdown>

    <button onClick={saveMaterialSummary}>
      💾 Save Summary
    </button>
  </div>
)}
</div>
                <h3>🤖 Ask AI from this Document</h3>

                <p>
                  Ask questions about the content of your uploaded material.
                </p>

                <textarea
                  value={materialQuestion}
                  onChange={e =>
                    setMaterialQuestion(e.target.value)
                  }
                  placeholder="Example: Explain this topic in simple words..."
                />

                <button
                  onClick={askMaterialQuestion}
                  disabled={askingMaterial}
                >
                  {askingMaterial
                    ? 'AI is thinking...'
                    : '✨ Ask StudyMate AI'}
                </button>

                {materialAnswer && (
                  <div className="resource-item">
                    <h4>🤖 StudyMate AI Answer</h4>

                    <ReactMarkdown>
  {materialAnswer.replace(/\\([*_#`])/g, '$1')}
</ReactMarkdown>
                  </div>
                )}
              </div>
            )}
                   </div>
        )}

      </div>

      {/* NOTES AND IMPORTANT QUESTIONS */}
      <div className="details-grid">
        <NotesSection subject={subject} />

        <ResourceSection subject={subject} />
      </div>
    </div>
  )
}

export default SubjectDetails
