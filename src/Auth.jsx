
import { useState } from 'react'
import { supabase } from './supabase'
import './Auth.css'

function Auth({ onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleAuth(event) {
    event.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      if (isLogin) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        })

        if (error) throw error

        onAuthSuccess(data.user)
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password
        })

        if (error) throw error

        if (data.session) {
          onAuthSuccess(data.user)
        } else {
          setMessage('Registration successful! Please check your email to confirm your account.')
        }
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>🎓 StudyMate AI</h1>
        <p>Your personal AI study companion</p>

        <h2>{isLogin ? 'Student Login' : 'Create Account'}</h2>

        <form onSubmit={handleAuth}>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />

          <button type="submit" disabled={loading}>
            {loading
              ? 'Please wait...'
              : isLogin
                ? 'Login'
                : 'Register'}
          </button>
        </form>

        {message && <p className="auth-message">{message}</p>}

        <p>
          {isLogin ? "Don't have an account?" : 'Already registered?'}
          <button
            className="auth-toggle"
            onClick={() => {
              setIsLogin(!isLogin)
              setMessage('')
            }}
          >
            {isLogin ? 'Register' : 'Login'}
          </button>
        </p>
      </div>
    </div>
  )
}

export default Auth
