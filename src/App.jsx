import { API_BASE_URL } from './api'
import Auth from './Auth'
import StudyPlanner from './StudyPlanner'
import SavedSummaries from './SavedSummaries'
import Subjects from './Subjects'
import { useState, useEffect } from 'react'
import QuickRevision from './QuickRevision'
import ReactMarkdown from 'react-markdown'
import { supabase } from './supabase'
import './App.css'

const welcomeMessage = {
  sender: 'ai',
  text: "Hello! I'm StudyMate AI. Ask me anything about your studies!"
}

function App() {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([welcomeMessage])
  const [isLoading, setIsLoading] = useState(false)

  const [activePage, setActivePage] = useState('chat')
  const [theme, setTheme] = useState(
    localStorage.getItem('studymate-theme') || 'light'
  )

  useEffect(() => {
    let mounted = true

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession()

      if (mounted) {
        if (error) console.error('Session error:', error.message)
        setUser(data.session?.user ?? null)
        setAuthLoading(false)
      }
    }

    checkSession()

    const { data } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null)
      }
    )

    return () => {
      mounted = false
      data.subscription.unsubscribe()
    }
  }, [])

  function changeTheme(newTheme) {
    setTheme(newTheme)
    localStorage.setItem('studymate-theme', newTheme)
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut()
    if (error) console.error('Logout error:', error.message)
  }

  async function handleSend() {
    if (message.trim() === '' || isLoading) return

    setIsLoading(true)
    const userQuestion = message.trim()

    setMessages(previous => [
      ...previous,
      { sender: 'user', text: userQuestion }
    ])

    setMessage('')

    try {
      const response = await fetch(
        `${API_BASE_URL}/ask?question=${encodeURIComponent(userQuestion)}`
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'AI request failed.')
      }

      setMessages(previous => [
        ...previous,
        { sender: 'ai', text: data.answer }
      ])
    } catch (error) {
      console.error('AI error:', error)

      setMessages(previous => [
        ...previous,
        {
          sender: 'ai',
          text: 'Sorry! Could not connect to the backend.'
        }
      ])
    } finally {
      setIsLoading(false)
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }

  function handleClearChat() {
    setMessages([welcomeMessage])
    setMessage('')
  }

  const userMessageCount = messages.filter(
    msg => msg.sender === 'user'
  ).length

  if (authLoading) {
    return <h2>Loading StudyMate AI...</h2>
  }

  if (!user) {
    return (
      <Auth
        onAuthSuccess={loggedInUser => setUser(loggedInUser)}
      />
    )
  }

  return (
    <div className={`chat-app theme-${theme}`}>

      <div className="theme-selector">
        <button onClick={() => changeTheme('light')}>☀️ Light</button>
        <button onClick={() => changeTheme('dark')}>🌙 Dark</button>
        <button onClick={() => changeTheme('lavender')}>💜 Lavender</button>
        <button onClick={handleLogout}>🚪 Logout</button>
      </div>

      <header className="chat-header">
        <h2>🎓 StudyMate AI</h2>
        <p>Your personal AI study companion</p>
      </header>

      <nav className="main-navigation">
        <button onClick={() => setActivePage('revision')}>
  ⚡ Quick Revision
</button>
        <button onClick={() => setActivePage('chat')}>
          💬 Ask AI
        </button>

        <button onClick={() => setActivePage('subjects')}>
          📚 My Subjects
        </button>

        <button onClick={() => setActivePage('planner')}>
          📅 Study Planner
        </button>

        <button onClick={() => setActivePage('summaries')}>
          📖 My Saved Summaries
        </button>
      </nav>

      {activePage === 'chat' ? (
        <main className="chat-container">

          <div className="chat-toolbar">
            <p>📊 Questions asked: {userMessageCount}</p>

            <button onClick={handleClearChat}>
              🗑️ Clear Chat
            </button>
          </div>

          <div className="chat-messages">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`message ${msg.sender}`}
              >
                {msg.sender === 'ai' ? (
                  <ReactMarkdown>
                    {msg.text}
                  </ReactMarkdown>
                ) : (
                  <p>{msg.text}</p>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="message ai">
                StudyMate AI is thinking...
              </div>
            )}
          </div>

          <div className="chat-input-area">
            <textarea
              value={message}
              onChange={event => setMessage(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask your study question..."
              rows={2}
            />

            <button
              onClick={handleSend}
              disabled={isLoading || !message.trim()}
            >
              {isLoading ? 'Thinking...' : 'Send'}
            </button>
          </div>

          <p className="chat-hint">
            Press Enter to send. Shift + Enter for a new line.
          </p>

        </main>
      ) : activePage === 'subjects' ? (
        <Subjects />
      ) : activePage === 'planner' ? (
  <StudyPlanner />
) : activePage === 'summaries' ? (
  <SavedSummaries />
) : (
  <QuickRevision />
)}

    </div>
  )
}

export default App
