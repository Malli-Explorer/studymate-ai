import { API_BASE_URL } from './api'
import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import './QuickRevision.css'

function QuickRevision() {
  const [items, setItems] = useState([])
  const [imageUrls, setImageUrls] = useState({})
  const [selectedImage, setSelectedImage] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [generatedQuestions, setGeneratedQuestions] = useState('')
  const [generatingQuestions, setGeneratingQuestions] = useState(false)
  const [showQuestions, setShowQuestions] = useState(false)
  const [subject, setSubject] = useState('')
  const [subjects, setSubjects] = useState([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [itemType, setItemType] = useState('Important Question')
  const [images, setImages] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [readingImage, setReadingImage] = useState(false)

  useEffect(() => {
    loadItems()
    loadSubjects()
  }, [])

  // SELECT AND VALIDATE IMAGES
  function handleImageSelection(event) {
    const selected = Array.from(event.target.files || [])

    const validImages = selected.filter(file => {
      if (!file.type.startsWith('image/')) {
        alert(`${file.name} is not an image.`)
        return false
      }

      if (file.size > 20 * 1024 * 1024) {
        alert(`${file.name} exceeds the 20 MB limit.`)
        return false
      }

      return true
    })

    setImages(previous => [...previous, ...validImages])
    event.target.value = ''
  }

  // LOAD SUBJECTS
  async function loadSubjects() {
    const { data: { user }, error: userError } =
      await supabase.auth.getUser()

    if (userError || !user) return

    const { data, error } = await supabase
      .from('subjects')
      .select('id, name')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })

    if (error) {
      console.error('Loading subjects error:', error)
      return
    }

    setSubjects(data || [])
  }

  // LOAD REVISION MATERIALS AND SIGNED IMAGE URLS
  async function loadItems() {
    setLoading(true)

    try {
      const { data, error } = await supabase
        .from('revision_items')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error

      setItems(data || [])

      const urlMap = {}

      for (const item of data || []) {
        for (const path of item.image_paths || []) {
          const { data: signedData, error: signedError } =
            await supabase.storage
              .from('study-materials')
              .createSignedUrl(path, 3600)

          if (!signedError && signedData) {
            urlMap[path] = signedData.signedUrl
          }
        }
      }

      setImageUrls(urlMap)
    } catch (error) {
      console.error('Loading revision materials error:', error)
      alert(error.message)
    } finally {
      setLoading(false)
    }
  }

  // AI IMAGE READING
  async function readImageWithAI() {
    if (images.length === 0) {
      alert('Please select an image first.')
      return
    }

    setReadingImage(true)

    try {
      const formData = new FormData()
      formData.append('file', images[0])

      const response = await fetch(
        `${API_BASE_URL}/read-image`,
        {
          method: 'POST',
          body: formData
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Image reading failed.')
      }

      const extracted = data.extracted_text || ''

      if (!extracted.trim()) {
        throw new Error('No readable text found in this image.')
      }

      setContent(previous =>
        previous.trim()
          ? `${previous}\n\n${extracted}`
          : extracted
      )

      alert('Image text extracted successfully! You can now edit it.')
    } catch (error) {
      console.error('AI image reading error:', error)
      alert(error.message)
    } finally {
      setReadingImage(false)
    }
  }

async function generateQuestions() {
  if (!content.trim()) {
    alert('Please enter or extract your notes first.')
    return
  }

  if (!subject) {
    alert('Please select a subject first.')
    return
  }

  setGeneratingQuestions(true)

  try {
    const response = await fetch(
      `${API_BASE_URL}/generate-questions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          subject: subject,
          notes: content,
          count: 5
        })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Question generation failed.')
    }

    setGeneratedQuestions(data.questions || '')
    setShowQuestions(true)

  } catch (error) {
    alert(error.message)
  } finally {
    setGeneratingQuestions(false)
  }
}

async function saveGeneratedQuestions() {
  if (!generatedQuestions.trim()) {
    alert('No questions available to save.')
    return
  }

  try {
    const { data: { user }, error: userError } =
      await supabase.auth.getUser()

    if (userError || !user) {
      throw new Error('Please log in first.')
    }

    const { error } = await supabase
      .from('revision_items')
      .insert([{
        user_id: user.id,
        subject: subject,
        title: 'AI Generated Revision Questions',
        content: generatedQuestions,
        item_type: 'Important Question',
        image_paths: []
      }])

    if (error) throw error

    setShowQuestions(false)
    setGeneratedQuestions('')

    await loadItems()

    alert('AI questions saved successfully!')
  } catch (error) {
    alert(error.message)
  }
}

  // SAVE REVISION MATERIAL
  async function addItem(event) {
    event.preventDefault()

    if (!subject.trim() || !title.trim()) {
      alert('Please enter subject and title.')
      return
    }

    if (!content.trim() && images.length === 0) {
      alert('Please add some text or at least one image.')
      return
    }

    setSaving(true)

    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser()

      if (userError || !user) {
        throw new Error('Please log in first.')
      }

      const uploadedPaths = []

      for (const image of images) {
        const safeName = image.name.replace(
          /[^a-zA-Z0-9._-]/g,
          '_'
        )

        const filePath =
          `${user.id}/${crypto.randomUUID()}-${safeName}`

        const { error: uploadError } = await supabase.storage
          .from('study-materials')
          .upload(filePath, image)

        if (uploadError) throw uploadError

        uploadedPaths.push(filePath)
      }

      const { error } = await supabase
        .from('revision_items')
        .insert([{
          user_id: user.id,
          subject: subject.trim(),
          title: title.trim(),
          content: content.trim(),
          item_type: itemType,
          image_paths: uploadedPaths
        }])

      if (error) {
        if (uploadedPaths.length > 0) {
          await supabase.storage
            .from('study-materials')
            .remove(uploadedPaths)
        }

        throw error
      }

      setSubject('')
      setTitle('')
      setContent('')
      setItemType('Important Question')
      setImages([])

      await loadItems()

      alert('Revision material saved successfully!')
    } catch (error) {
      console.error('Revision upload error:', error)
      alert(error.message)
    } finally {
      setSaving(false)
    }
  }

  // MARK AS REVISED
  async function toggleCompleted(id, completed) {
    const { error } = await supabase
      .from('revision_items')
      .update({ completed: !completed })
      .eq('id', id)

    if (error) {
      alert(error.message)
      return
    }

    await loadItems()
  }

  // DELETE REVISION MATERIAL
  async function deleteItem(item) {
    if (!window.confirm('Delete this revision item?')) return

    const { error } = await supabase
      .from('revision_items')
      .delete()
      .eq('id', item.id)

    if (error) {
      alert(error.message)
      return
    }

    if (item.image_paths?.length) {
      const { error: storageError } = await supabase.storage
        .from('study-materials')
        .remove(item.image_paths)

      if (storageError) {
        console.error('Image deletion error:', storageError)
      }
    }

    await loadItems()
  }

  return (
    <div className="quick-revision">

      <h2>⚡ Quick Revision</h2>

      <p>
        Save important questions, formulas and handwritten notes.
      </p>

      {/* ADD REVISION MATERIAL */}
      <form className="revision-form" onSubmit={addItem}>

        <h3>Add Revision Material</h3>

        <select
          value={subject}
          onChange={e => setSubject(e.target.value)}
          required
        >
          <option value="">Select Subject</option>

          {subjects.map(item => (
            <option key={item.id} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>

        <select
          value={itemType}
          onChange={e => setItemType(e.target.value)}
        >
          <option>Important Question</option>
          <option>Formula</option>
          <option>Short Note</option>
        </select>

        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Enter title"
          required
        />

        <textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="Write notes or extract text using AI..."
          rows={5}
        />

        <label>📷 Upload images or take photos</label>

        <input
          type="file"
          accept="image/*"
          multiple
          onChange={handleImageSelection}
        />

        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleImageSelection}
        />

        {/* SELECTED IMAGE LIST */}
        {images.length > 0 && (
          <div>
            <p>{images.length} image(s) selected</p>

            {images.map((image, index) => (
              <div key={`${image.name}-${index}`}>
                {image.name}

                <button
                  type="button"
                  onClick={() =>
                    setImages(previous =>
                      previous.filter((_, i) => i !== index)
                    )
                  }
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}

        {/* AI BUTTON - CORRECT POSITION */}
        <button
          type="button"
          onClick={readImageWithAI}
          disabled={readingImage || images.length === 0}
        >
          {readingImage
            ? 'Reading Image...'
            : '🤖 Read Image with AI'}
        </button>
        <button
  type="button"
  onClick={generateQuestions}
  disabled={generatingQuestions || !content.trim()}
>
  {generatingQuestions
    ? 'Generating Questions...'
    : '🤖 Generate Revision Questions'}
</button>
        <button type="submit" disabled={saving || readingImage}>
          {saving ? 'Uploading...' : '＋ Save Revision Material'}
        </button>

      </form>

      {/* SAVED REVISION MATERIALS */}
      <h3>My Revision Materials</h3>

      {loading ? (
        <p>Loading revision materials...</p>
      ) : items.length === 0 ? (
        <p>No revision materials yet.</p>
      ) : (
        items.map(item => (
          <div className="revision-card" key={item.id}>

            <h3>{item.title}</h3>

            <p>
              <strong>Subject:</strong> {item.subject}
            </p>

            <p>
              <strong>Type:</strong> {item.item_type}
            </p>

            {item.content && (
              <p className="revision-content">
                {item.content}
              </p>
            )}

            {item.image_paths?.length > 0 && (
              <div className="revision-images">

                {item.image_paths.map((path, index) => (
                  imageUrls[path] && (
                    <img
                      key={path}
                      src={imageUrls[path]}
                      alt={`Revision material ${index + 1}`}
                      onClick={() => {
                        setSelectedImage(imageUrls[path])
                        setZoom(1)
                      }}
                      style={{ cursor: 'pointer' }}
                    />
                  )
                ))}

              </div>
            )}

            <p>
              Status: {item.completed
                ? '✅ Revised'
                : '📖 Not revised'}
            </p>

            <button
              onClick={() =>
                toggleCompleted(item.id, item.completed)
              }
            >
              {item.completed
                ? 'Mark Not Revised'
                : 'Mark as Revised'}
            </button>

            <button onClick={() => deleteItem(item)}>
              🗑️ Delete
            </button>

          </div>
        ))
      )}

{/* AI GENERATED QUESTIONS POPUP */}
{showQuestions && (
  <div
    className="image-modal"
    onClick={() => setShowQuestions(false)}
  >
    <div
      className="image-modal-content"
      onClick={e => e.stopPropagation()}
    >
      <h2>🤖 AI Generated Revision Questions</h2>

      <div className="generated-questions">
        <pre style={{
          whiteSpace: 'pre-wrap',
          fontFamily: 'inherit',
          lineHeight: '1.7'
        }}>
          {generatedQuestions}
        </pre>
      </div>

      <div className="image-controls">
        <button
          type="button"
          onClick={saveGeneratedQuestions}
        >
          💾 Save Questions
        </button>

        <button
          type="button"
          onClick={() => setShowQuestions(false)}
        >
          ✕ Close
        </button>
      </div>
    </div>
  </div>
)}


      {/* IMAGE ZOOM POPUP */}
      {selectedImage && (
        <div
          className="image-modal"
          onClick={() => setSelectedImage(null)}
        >

          <div
            className="image-modal-content"
            onClick={e => e.stopPropagation()}
          >

            <div className="image-controls">

              <button
                type="button"
                onClick={() =>
                  setZoom(z => Math.min(z + 0.25, 3))
                }
              >
                ＋ Zoom In
              </button>

              <button
                type="button"
                onClick={() =>
                  setZoom(z => Math.max(z - 0.25, 0.5))
                }
              >
                − Zoom Out
              </button>

              <button
                type="button"
                onClick={() => setZoom(1)}
              >
                ↺ Reset
              </button>

              <button
                type="button"
                onClick={() => setSelectedImage(null)}
              >
                ✕ Close
              </button>

            </div>

            <img
              src={selectedImage}
              alt="Full size revision material"
              style={{
                transform: `scale(${zoom})`,
                transition: 'transform 0.2s ease'
              }}
            />

          </div>
        </div>
      )}

    </div>
  )
}

export default QuickRevision
