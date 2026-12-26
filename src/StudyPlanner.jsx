
import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import './StudyPlanner.css'

function StudyPlanner() {
  const [sessions, setSessions] = useState([])
  const [goals, setGoals] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editingGoalId, setEditingGoalId] = useState(null)

  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [studyDate, setStudyDate] = useState(
    new Date().toLocaleDateString('en-CA')
  )
  const [startTime, setStartTime] = useState('08:00')
  const [endTime, setEndTime] = useState('09:00')
  const [selectedGoalId, setSelectedGoalId] = useState('')

  const [goalTitle, setGoalTitle] = useState('')
  const [goalDescription, setGoalDescription] = useState('')
  const [targetDate, setTargetDate] = useState('')

  // OPTIONAL QUICK REVISION SAVE
  const [revisionSession, setRevisionSession] = useState(null)
  const [revisionTitle, setRevisionTitle] = useState('')
  const [revisionContent, setRevisionContent] = useState('')
  const [revisionType, setRevisionType] = useState('Short Note')

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)

    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser()

      if (userError || !user) {
        throw new Error('Please log in first.')
      }

      const [sessionResult, goalResult] = await Promise.all([
        supabase
          .from('study_sessions')
          .select('*')
          .eq('user_id', user.id)
          .order('study_date', { ascending: true })
          .order('start_time', { ascending: true }),

        supabase
          .from('study_goals')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
      ])

      if (sessionResult.error) throw sessionResult.error
      if (goalResult.error) throw goalResult.error

      setSessions(sessionResult.data || [])
      setGoals(goalResult.data || [])
    } catch (error) {
      console.error('Loading planner:', error)
      alert(error.message)
    } finally {
      setLoading(false)
    }
  }

  // =========================
  // LONG-TERM GOALS
  // =========================

  function resetGoalForm() {
    setEditingGoalId(null)
    setGoalTitle('')
    setGoalDescription('')
    setTargetDate('')
  }

  async function saveGoal(event) {
    event.preventDefault()

    if (!goalTitle.trim()) {
      alert('Please enter a goal name.')
      return
    }

    setSaving(true)

    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser()

      if (userError || !user) {
        throw new Error('Please log in first.')
      }

      const goalData = {
        title: goalTitle.trim(),
        description: goalDescription.trim(),
        target_date: targetDate || null
      }

      if (editingGoalId) {
        const { error } = await supabase
          .from('study_goals')
          .update(goalData)
          .eq('id', editingGoalId)
          .eq('user_id', user.id)

        if (error) throw error

        alert('Goal updated successfully!')
      } else {
        const { error } = await supabase
          .from('study_goals')
          .insert({
            user_id: user.id,
            ...goalData
          })

        if (error) throw error

        alert('Your new goal has been added!')
      }

      resetGoalForm()
      await loadData()

    } catch (error) {
      console.error('Goal save error:', error)
      alert(error.message)
    } finally {
      setSaving(false)
    }
  }

  function editGoal(goal) {
    setEditingGoalId(goal.id)
    setGoalTitle(goal.title)
    setGoalDescription(goal.description || '')
    setTargetDate(goal.target_date || '')

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  async function deleteGoal(id) {
    const confirmed = window.confirm(
      'Delete this goal? Your study sessions will remain.'
    )

    if (!confirmed) return

    const { error } = await supabase
      .from('study_goals')
      .delete()
      .eq('id', id)

    if (error) {
      alert(error.message)
      return
    }

    if (editingGoalId === id) resetGoalForm()

    await loadData()
    alert('Goal deleted successfully!')
  }

  // =========================
  // STUDY SESSIONS
  // =========================

  function resetForm() {
    setEditingId(null)
    setTitle('')
    setSubject('')
    setDescription('')
    setStudyDate(new Date().toLocaleDateString('en-CA'))
    setStartTime('08:00')
    setEndTime('09:00')
    setSelectedGoalId('')
  }

  async function saveSession(event) {
    event.preventDefault()

    if (!title.trim() || !subject.trim()) {
      alert('Please enter the task and subject.')
      return
    }

    if (endTime <= startTime) {
      alert('End time must be after start time.')
      return
    }

    setSaving(true)

    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser()

      if (userError || !user) {
        throw new Error('Please log in first.')
      }

      const sessionData = {
        title: title.trim(),
        subject: subject.trim(),
        description: description.trim(),
        study_date: studyDate,
        start_time: startTime,
        end_time: endTime,
        goal_id: selectedGoalId || null
      }

      if (editingId) {
        const { error } = await supabase
          .from('study_sessions')
          .update(sessionData)
          .eq('id', editingId)
          .eq('user_id', user.id)

        if (error) throw error

        alert('Study session updated successfully!')
      } else {
        const { error } = await supabase
          .from('study_sessions')
          .insert({
            user_id: user.id,
            ...sessionData
          })

        if (error) throw error

        alert('Study session added successfully!')
      }

      resetForm()
      await loadData()

    } catch (error) {
      console.error('Save session error:', error)
      alert(error.message)
    } finally {
      setSaving(false)
    }
  }

  function editSession(session) {
    setEditingId(session.id)
    setTitle(session.title)
    setSubject(session.subject)
    setDescription(session.description || '')
    setStudyDate(session.study_date)
    setStartTime(session.start_time.slice(0, 5))
    setEndTime(session.end_time.slice(0, 5))
    setSelectedGoalId(session.goal_id || '')

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  // =========================
  // COMPLETE TASK + REVISION
  // =========================

  async function toggleCompleted(session) {
    const newStatus = !session.completed

    const { error } = await supabase
      .from('study_sessions')
      .update({ completed: newStatus })
      .eq('id', session.id)

    if (error) {
      alert(error.message)
      return
    }

    await loadData()

    if (newStatus) {
      setRevisionSession(session)
      setRevisionTitle(session.title)
      setRevisionContent('')
      setRevisionType('Short Note')
    } else {
      setRevisionSession(null)
    }
  }

  async function saveToQuickRevision(event) {
    event.preventDefault()

    if (!revisionContent.trim()) {
      alert('Please enter something to save.')
      return
    }

    setSaving(true)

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
          subject: revisionSession.subject,
          title: revisionTitle.trim() || revisionSession.title,
          content: revisionContent.trim(),
          item_type: revisionType,
          image_paths: []
        }])

      if (error) throw error

      setRevisionSession(null)
      setRevisionContent('')

      alert('Saved successfully to Quick Revision! 📚')

    } catch (error) {
      console.error('Quick Revision save error:', error)
      alert(error.message)
    } finally {
      setSaving(false)
    }
  }

  function skipRevisionSave() {
    setRevisionSession(null)
    setRevisionContent('')
  }

  async function deleteSession(id) {
    const confirmed = window.confirm(
      'Delete this study session?'
    )

    if (!confirmed) return

    const { error } = await supabase
      .from('study_sessions')
      .delete()
      .eq('id', id)

    if (error) {
      alert(error.message)
      return
    }

    if (editingId === id) resetForm()

    await loadData()
    alert('Study session deleted successfully!')
  }

  // =========================
  // OVERALL PROGRESS
  // =========================

  const completedCount = sessions.filter(
    session => session.completed
  ).length

  const progress = sessions.length
    ? Math.round((completedCount / sessions.length) * 100)
    : 0

  // =========================
  // GOAL-WISE PROGRESS
  // =========================

  function getGoalProgress(goalId) {
    const goalSessions = sessions.filter(
      session => session.goal_id === goalId
    )

    const completed = goalSessions.filter(
      session => session.completed
    ).length

    const total = goalSessions.length

    const percentage = total > 0
      ? Math.round((completed / total) * 100)
      : 0

    return { completed, total, percentage }
  }
  // =========================
// TODAY'S DASHBOARD
// =========================

const today = new Date().toLocaleDateString('en-CA')

const todaysTasks = sessions.filter(
  session => session.study_date === today
)

const todaysCompleted = todaysTasks.filter(
  session => session.completed
).length

const todaysPending = todaysTasks.length - todaysCompleted

const todayProgress = todaysTasks.length > 0
  ? Math.round((todaysCompleted / todaysTasks.length) * 100)
  : 0

const dailyMessage = todaysTasks.length === 0
  ? "A fresh day! Add your first study task."
  : todaysPending === 0
    ? "Amazing! You completed all your tasks today! 🎉"
    : "Keep going! Every small step brings you closer to your goal. 💪"

// =========================
// STUDY STREAK TRACKER
// =========================

const completedStudyDates = [
  ...new Set(
    sessions
      .filter(session => session.completed)
      .map(session => session.study_date)
  )
].sort()

const activeStudyDays = completedStudyDates.length

const getPreviousDate = dateString => {
  const [year, month, day] = dateString.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  date.setDate(date.getDate() - 1)

  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')

  return `${y}-${m}-${d}`
}

let currentStreak = 0

let streakDate = completedStudyDates.includes(today)
  ? today
  : getPreviousDate(today)

while (completedStudyDates.includes(streakDate)) {
  currentStreak++
  streakDate = getPreviousDate(streakDate)
}

let bestStreak = 0
let runningStreak = 0
let previousDate = null

completedStudyDates.forEach(date => {
  if (previousDate && getPreviousDate(date) === previousDate) {
    runningStreak++
  } else {
    runningStreak = 1
  }

  bestStreak = Math.max(bestStreak, runningStreak)
  previousDate = date
})

// =========================
// WEEKLY STUDY ANALYTICS
// =========================

const todayDate = new Date()
const weekStart = new Date(todayDate)
const dayOfWeek = (todayDate.getDay() + 6) % 7

weekStart.setDate(todayDate.getDate() - dayOfWeek)
weekStart.setHours(0, 0, 0, 0)

const weekDates = Array.from({ length: 7 }, (_, index) => {
  const date = new Date(weekStart)
  date.setDate(weekStart.getDate() + index)

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
})

const weeklyData = weekDates.map((date, index) => {
  const dayTasks = sessions.filter(
    session => session.study_date === date
  )

  return {
    day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][index],
    total: dayTasks.length,
    completed: dayTasks.filter(session => session.completed).length
  }
})

const weeklyTotal = weeklyData.reduce(
  (sum, day) => sum + day.total, 0
)

const weeklyCompleted = weeklyData.reduce(
  (sum, day) => sum + day.completed, 0
)

const weeklyProgress = weeklyTotal > 0
  ? Math.round((weeklyCompleted / weeklyTotal) * 100)
  : 0

const weeklyStudyHours = sessions
  .filter(session =>
    session.completed && weekDates.includes(session.study_date)
  )
  .reduce((sum, session) => {
    const [startHour, startMinute] = session.start_time.split(':').map(Number)
    const [endHour, endMinute] = session.end_time.split(':').map(Number)

    return sum + (endHour * 60 + endMinute - startHour * 60 - startMinute) / 60
  }, 0)

const mostProductiveDay = [...weeklyData].sort(
  (a, b) => b.completed - a.completed
)[0]

// =========================
// SMART NOTIFICATIONS
// =========================

const notifications = []

// Session notifications
sessions.forEach(session => {
  if (!session.completed && session.study_date < today) {
    notifications.push({
      id: `overdue-${session.id}`,
      message: `⏰ Overdue task: ${session.title}`,
      type: 'Pending'
    })
  } else if (!session.completed && session.study_date === today) {
    notifications.push({
      id: `today-${session.id}`,
      message: `📚 Today's task: ${session.title}`,
      type: 'Reminder'
    })
  } else if (!session.completed && session.study_date > today) {
    const daysUntil = Math.ceil(
      (new Date(session.study_date + 'T00:00:00') -
       new Date(today + 'T00:00:00')) / 86400000
    )

    if (daysUntil === 1) {
      notifications.push({
        id: `tomorrow-${session.id}`,
        message: `📅 Tomorrow's task: ${session.title}`,
        type: 'Upcoming'
      })
    }
  }
})

// Completed tasks notification
const completedToday = sessions.filter(
  session => session.completed && session.study_date === today
).length

if (completedToday > 0) {
  notifications.push({
    id: 'completed-today',
    message: `🎉 You completed ${completedToday} task(s) today!`,
    type: 'Success'
  })
}

// Long-term goal notifications
goals.forEach(goal => {
  if (goal.target_date && goal.target_date === today) {
    notifications.push({
      id: `goal-${goal.id}`,
      message: `🎯 Goal deadline is today: ${goal.title}`,
      type: 'Goal Reminder'
    })
  }

  const goalProgress = getGoalProgress(goal.id)

  if (
    goalProgress.total > 0 &&
    goalProgress.percentage === 100
  ) {
    notifications.push({
      id: `goal-complete-${goal.id}`,
      message: `🏆 Goal completed: ${goal.title}`,
      type: 'Goal Success'
    })
  }
})

  // =========================
  // USER INTERFACE
  // =========================

  return (
    <div className="study-planner">

      <h2>🚀 My Learning Journey</h2>

      <p>
        Set meaningful goals, plan your study, and make progress
        one step at a time.
      </p>

{/* SMART DAILY DASHBOARD */}
<div className="planner-progress">
  <h3>☀️ Today's Study Dashboard</h3>

  <div className="daily-stats">
    <div className="daily-stat-card">
      <h2>{todaysTasks.length}</h2>
      <p>Today's Tasks</p>
    </div>

    <div className="daily-stat-card">
      <h2>{todaysCompleted}</h2>
      <p>Completed</p>
    </div>

    <div className="daily-stat-card">
      <h2>{todaysPending}</h2>
      <p>Pending</p>
    </div>
  </div>

  <h4>Today's Progress</h4>

  <div className="progress-track">
    <div
      className="progress-fill"
      style={{ width: `${todayProgress}%` }}
    />
  </div>

  <p>{todayProgress}% completed</p>
  <p>{dailyMessage}</p>
</div>

{/* STUDY STREAK TRACKER */}
<div className="planner-progress streak-section">
  <h3>🔥 Your Study Consistency</h3>

  <div className="daily-stats">
    <div className="daily-stat-card">
      <h2>🔥 {currentStreak}</h2>
      <p>Current Streak</p>
    </div>

    <div className="daily-stat-card">
      <h2>{activeStudyDays}</h2>
      <p>Active Study Days</p>
    </div>

    <div className="daily-stat-card">
      <h2>🏆 {bestStreak}</h2>
      <p>Best Streak</p>
    </div>
  </div>

  <p>
    {currentStreak === 0
      ? "Complete a task today to start your study streak! 🌱"
      : currentStreak >= 7
        ? "Amazing consistency! Keep learning! 🚀"
        : "One day at a time. You're making progress! 💪"}
  </p>
</div>
{/* SMART NOTIFICATIONS */}
<div className="planner-progress notification-section">
  <h3>🔔 Smart Notifications</h3>

  <p>
    You have {notifications.length} notification(s).
  </p>

  {notifications.length === 0 ? (
    <p>✨ You're all caught up! Keep up the great work.</p>
  ) : (
    <div className="notification-list">
      {notifications.map(notification => (
        <div
          key={notification.id}
          className="notification-card"
        >
          <p>{notification.message}</p>
          <span>{notification.type}</span>
        </div>
      ))}
    </div>
  )}
</div>

      {/* LONG-TERM GOALS */}

      <div className="planner-sessions">

        <h3>🎯 My Long-Term Goals</h3>

        <p>
          What do you want to achieve? Add your goals here.
        </p>

        <form className="planner-form" onSubmit={saveGoal}>

          <h3>
            {editingGoalId ? '✏️ Edit Goal' : '➕ Create a Goal'}
          </h3>

          <label>Goal Name</label>

          <input
            value={goalTitle}
            onChange={e => setGoalTitle(e.target.value)}
            placeholder="Example: Crack GATE 2028"
            required
          />

          <label>Description</label>

          <textarea
            value={goalDescription}
            onChange={e => setGoalDescription(e.target.value)}
            placeholder="What do you want to achieve?"
          />

          <label>Target Date (Optional)</label>

          <input
            type="date"
            value={targetDate}
            onChange={e => setTargetDate(e.target.value)}
          />

          <button type="submit" disabled={saving}>
            {saving
              ? 'Saving...'
              : editingGoalId
                ? '💾 Update Goal'
                : '🎯 Add Goal'}
          </button>

          {editingGoalId && (
            <button
              type="button"
              onClick={resetGoalForm}
              disabled={saving}
            >
              Cancel Editing
            </button>
          )}

        </form>

        <div className="goal-list">

          {loading ? (
            <p>Loading goals...</p>
          ) : goals.length === 0 ? (
            <p>
              No goals yet. Add something you want to achieve!
            </p>
          ) : (
            goals.map(goal => {
              const goalProgress = getGoalProgress(goal.id)

              return (
                <div className="session-card" key={goal.id}>

                  <h3>🎯 {goal.title}</h3>

                  {goal.description && (
                    <p>{goal.description}</p>
                  )}

                  {goal.target_date && (
                    <p>📅 Target: {goal.target_date}</p>
                  )}

                  <h4>📈 Goal Progress</h4>

                  <p>
                    {goalProgress.completed} / {goalProgress.total} tasks completed
                  </p>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${goalProgress.percentage}%`
                      }}
                    />
                  </div>

                  <p>{goalProgress.percentage}% completed</p>

                  <button onClick={() => editGoal(goal)}>
                    ✏️ Edit
                  </button>

                  <button onClick={() => deleteGoal(goal.id)}>
                    🗑️ Delete
                  </button>

                </div>
              )
            })
          )}

        </div>
      </div>
    
{/* WEEKLY STUDY ANALYTICS */}
<div className="planner-progress weekly-analytics">
  <h3>📊 Weekly Study Analytics</h3>

  <div className="daily-stats">
    <div className="daily-stat-card">
      <h2>{weeklyCompleted}/{weeklyTotal}</h2>
      <p>Tasks Completed</p>
    </div>

    <div className="daily-stat-card">
      <h2>{weeklyProgress}%</h2>
      <p>Weekly Progress</p>
    </div>

    <div className="daily-stat-card">
      <h2>{weeklyStudyHours.toFixed(1)}h</h2>
      <p>Study Hours</p>
    </div>
  </div>

  <h4>Daily Performance</h4>

  {weeklyData.map(day => (
    <div key={day.day} className="weekly-day">
      <div className="weekly-day-info">
        <strong>{day.day}</strong>
        <span>{day.completed}/{day.total} completed</span>
      </div>

      <div className="progress-track">
        <div
          className="progress-fill"
          style={{
            width: `${day.total > 0
              ? (day.completed / day.total) * 100
              : 0}%`
          }}
        />
      </div>
    </div>
  ))}

  <p>
    🏆 Most productive day: {
      weeklyTotal > 0
        ? mostProductiveDay.day
        : "Not enough data yet"
    }
  </p>
</div>


      {/* OVERALL PROGRESS */}

      <div className="planner-progress">

        <h3>📈 Overall Study Progress</h3>

        <h2>{completedCount} / {sessions.length}</h2>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p>{progress}% completed</p>

      </div>

      {/* DAILY TASK FORM */}

      <form className="planner-form" onSubmit={saveSession}>

        <h3>
          {editingId
            ? '✏️ Edit Study Task'
            : '➕ Add a Daily Study Task'}
        </h3>

        <label>Task Name</label>

        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Example: Study Binary Trees"
          required
        />

        <label>Subject</label>

        <input
          value={subject}
          onChange={e => setSubject(e.target.value)}
          placeholder="Example: Data Structures"
          required
        />

        <label>Connect to a Goal (Optional)</label>

        <select
          value={selectedGoalId}
          onChange={e => setSelectedGoalId(e.target.value)}
        >
          <option value="">No specific goal</option>

          {goals.map(goal => (
            <option key={goal.id} value={goal.id}>
              {goal.title}
            </option>
          ))}
        </select>

        <label>Description</label>

        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="What will you study?"
        />

        <label>Study Date</label>

        <input
          type="date"
          value={studyDate}
          onChange={e => setStudyDate(e.target.value)}
          required
        />

        <label>Start Time</label>

        <input
          type="time"
          value={startTime}
          onChange={e => setStartTime(e.target.value)}
          required
        />

        <label>End Time</label>

        <input
          type="time"
          value={endTime}
          onChange={e => setEndTime(e.target.value)}
          required
        />

        <button type="submit" disabled={saving}>
          {saving
            ? 'Saving...'
            : editingId
              ? '💾 Update Task'
              : '➕ Add Task'}
        </button>

        {editingId && (
          <button
            type="button"
            onClick={resetForm}
            disabled={saving}
          >
            ✖ Cancel Editing
          </button>
        )}

      </form>

      {/* DAILY TASK LIST */}

      <div className="planner-sessions">

        <h3>📚 My Daily Study Tasks</h3>

        {loading ? (
          <p>Loading tasks...</p>
        ) : sessions.length === 0 ? (
          <p>No study tasks yet. Add your first task!</p>
        ) : (
          sessions.map(session => {

            const linkedGoal = goals.find(
              goal => goal.id === session.goal_id
            )

            return (
              <div className="session-card" key={session.id}>

                <h3>{session.title}</h3>

                <p>📘 {session.subject}</p>

                {linkedGoal && (
                  <p>🎯 Goal: {linkedGoal.title}</p>
                )}

                {session.description && (
                  <p>{session.description}</p>
                )}

                <p>📅 {session.study_date}</p>

                <p>
                  🕒 {session.start_time.slice(0, 5)}
                  {' - '}
                  {session.end_time.slice(0, 5)}
                </p>

                <p>
                  Status: {session.completed
                    ? 'Completed ✅'
                    : 'Pending'}
                </p>

                <button onClick={() => editSession(session)}>
                  ✏️ Edit
                </button>

                <button onClick={() => toggleCompleted(session)}>
                  {session.completed
                    ? '↩️ Mark Pending'
                    : '✅ Mark Completed'}
                </button>

                <button onClick={() => deleteSession(session.id)}>
                  🗑️ Delete
                </button>

              </div>
            )
          })
        )}

      </div>

      {/* OPTIONAL QUICK REVISION POPUP */}

      {revisionSession && (
        <div
          className="image-modal"
          onClick={skipRevisionSave}
        >
          <div
            className="image-modal-content"
            onClick={e => e.stopPropagation()}
          >

            <h2>🎉 Great work!</h2>

            <p>
              You've completed <strong>{revisionSession.title}</strong>.
            </p>

            <p>
              Would you like to save what you learned to Quick Revision?
            </p>

            <form
              className="planner-form"
              onSubmit={saveToQuickRevision}
            >

              <label>Revision Material Type</label>

              <select
                value={revisionType}
                onChange={e => setRevisionType(e.target.value)}
              >
                <option>Short Note</option>
                <option>Formula</option>
                <option>Important Question</option>
              </select>

              <label>Title</label>

              <input
                value={revisionTitle}
                onChange={e => setRevisionTitle(e.target.value)}
                placeholder="Revision title"
                required
              />

              <label>What did you learn?</label>

              <textarea
                value={revisionContent}
                onChange={e => setRevisionContent(e.target.value)}
                placeholder="Write your notes, formulas or important points..."
                rows={5}
                required
              />

              <button type="submit" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : '📚 Save to Quick Revision'}
              </button>

              <button
                type="button"
                onClick={skipRevisionSave}
                disabled={saving}
              >
                Maybe Later
              </button>

            </form>

          </div>
        </div>
      )}

    </div>
  )
}

export default StudyPlanner
