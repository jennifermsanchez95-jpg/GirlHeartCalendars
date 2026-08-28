import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loading) {
    return <div style={styles.center}>Loading...</div>
  }

  if (!session) {
    return <Auth />
  }

  return <Dashboard session={session} />
}

function Auth() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({
        email,
        password,
      })

      if (error) {
        setMessage(error.message)
      } else {
        setMessage(
          'Account created! Check your email if confirmation is required.'
        )
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        setMessage(error.message)
      }
    }

    setLoading(false)
  }

  return (
    <div style={styles.page}>
      <div style={styles.authCard}>
        <h1 style={styles.title}>Course Planner</h1>

        <p style={styles.subtitle}>
          Organize your courses, assignments, and deadlines.
        </p>

        <h2>{isSignUp ? 'Create Account' : 'Welcome Back'}</h2>

        <form onSubmit={handleSubmit}>
          <label style={styles.label}>Email</label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            style={styles.input}
          />

          <label style={styles.label}>Password</label>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            minLength={6}
            style={styles.input}
          />

          <button type="submit" disabled={loading} style={styles.button}>
            {loading
              ? 'Please wait...'
              : isSignUp
                ? 'Create Account'
                : 'Log In'}
          </button>
        </form>

        {message && <p style={styles.message}>{message}</p>}

        <button
          onClick={() => {
            setIsSignUp(!isSignUp)
            setMessage('')
          }}
          style={styles.linkButton}
        >
          {isSignUp
            ? 'Already have an account? Log in'
            : "Don't have an account? Sign up"}
        </button>
      </div>
    </div>
  )
}

function Dashboard({ session }) {
  const [courses, setCourses] = useState([])
  const [calendarDate, setCalendarDate] = useState(new Date())
  const [showCourseForm, setShowCourseForm] = useState(false)
const [upcomingAssignments, setUpcomingAssignments] = useState([])
 const [view, setView] = useState('list')
const [courseName, setCourseName] = useState('')
  const [courseCode, setCourseCode] = useState('')
 const [courseDays, setCourseDays] = useState([])
const [startTime, setStartTime] = useState('')
const [endTime, setEndTime] = useState('')
const [location, setLocation] = useState('')
const [imageUrl, setImageUrl] = useState('')
const [imageFile, setImageFile] = useState(null)
  const [professor, setProfessor] = useState('')
  const [meetingDays, setMeetingDays] = useState('')
  const [meetingTime, setMeetingTime] = useState('')  
const [editingCourse, setEditingCourse] = useState(null)

  const [message, setMessage] = useState('')

  useEffect(() => {
    loadCourses()
  }, [])
useEffect(() => {
  loadUpcomingAssignments()
}, [courses])

async function loadUpcomingAssignments() {
  const { data, error } = await supabase
    .from('assignments')
    .select(`
      *,
      courses (
        name,
        code
      )
    `)
    .eq('user_id', session.user.id)
    .eq('completed', false)
    .not('due_date', 'is', null)
    .order('due_date', { ascending: true })

  if (error) {
    setMessage(error.message)
    return
  }

  setUpcomingAssignments(data || [])
}
  async function addAssignment(e) {
    e.preventDefault()
    setMessage('')
alert(
  editingAssignment
    ? `EDITING: ${editingAssignment.id}`
    : 'ADDING NEW ASSIGNMENT'
)
    const {
      data: { user },
    } = await supabase.auth.getUser()

    const assignmentData = {
      course_id: course.id,
      user_id: user.id,
      title,
      description,
      type,
      due_date: dueDate || null,
      due_time: dueTime || null,
    }

    // EDIT existing assignment
    if (editingAssignment) {
      const { data, error } = await supabase
        .from('assignments')
        .update(assignmentData)
        .eq('id', editingAssignment.id)
        .select()
        .single()

      if (error) {
        setMessage(error.message)
        return
      }

      setAssignments(
        assignments
          .map((assignment) =>
            assignment.id === editingAssignment.id
              ? data
              : assignment
          )
          .sort(
            (a, b) =>
              new Date(a.due_date || '9999-12-31') -
              new Date(b.due_date || '9999-12-31')
          )
      )
    } else {
      // ADD new assignment
      const { data, error } = await supabase
        .from('assignments')
        .insert(assignmentData)
        .select()
        .single()

      if (error) {
        setMessage(error.message)
        return
      }

      setAssignments(
        [...assignments, data].sort(
          (a, b) =>
            new Date(a.due_date || '9999-12-31') -
            new Date(b.due_date || '9999-12-31')
        )
      )
    }

    // Reset form
    setTitle('')
    setDescription('')
    setType('Assignment')
    setDueDate('')
    setDueTime('')
    setEditingAssignment(null)
    setShowAssignmentForm(false)
  }
  async function loadCourses() {
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: true })

    if (error) {
      setMessage(error.message)
    } else {
      setCourses(data || [])
    }
  }

  async function addCourse(e) {
  e.preventDefault()
  setMessage('')

  let uploadedImageUrl = imageUrl

  // Upload a new image if one was selected
  if (imageFile) {
    const fileExt = imageFile.name.split('.').pop()
    const fileName = `${crypto.randomUUID()}.${fileExt}`

 const { data: uploadData, error: uploadError } = await supabase.storage
  .from('course-images')
  .upload(fileName, imageFile, {
    contentType: imageFile.type,
    upsert: false,
  })

console.log('UPLOAD RESULT:', {
  uploadData,
  uploadError,
})

    if (uploadError) {
      setMessage(uploadError.message)
      return
    }

    const { data: publicUrlData } = supabase.storage
      .from('course-images')
      .getPublicUrl(fileName)

    uploadedImageUrl = publicUrlData.publicUrl
  }

  const courseData = {
    user_id: session.user.id,
    name: courseName,
    code: courseCode,
    professor,
    meeting_days: courseDays.join(', '),
    meeting_time: `${startTime} - ${endTime}`,
    location,
    image_url: uploadedImageUrl,
  }

  // EDIT existing course
  if (editingCourse) {
    const { data, error } = await supabase
      .from('courses')
      .update(courseData)
      .eq('id', editingCourse.id)
      .select()
      .single()

    if (error) {
      setMessage(error.message)
      return
    }

    setCourses(
      courses.map((course) =>
        course.id === editingCourse.id ? data : course
      )
    )
  } else {
    // ADD new course
    const { data, error } = await supabase
      .from('courses')
      .insert(courseData)
      .select()
      .single()

    if (error) {
      setMessage(error.message)
      return
    }

    setCourses([...courses, data])
  }

  // Reset form
  setCourseName('')
  setCourseCode('')
  setProfessor('')
  setCourseDays([])
  setStartTime('')
  setEndTime('')
  setLocation('')
  setImageUrl('')
  setImageFile(null)
  setEditingCourse(null)
  setShowCourseForm(false)
}
  async function deleteCourse(courseId) {
    const { error } = await supabase
      .from('courses')
      .delete()
      .eq('id', courseId)

    if (error) {
      setMessage(error.message)
      return
    }

    setCourses(courses.filter((course) => course.id !== courseId))
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  return (
    <div style={styles.page}>
      <div style={styles.dashboard}>

        <header style={styles.header}>
  <div>
    <h1
      style={{
        margin: 0,
        color: '#ff1493',
        fontFamily: "'Great Vibes', cursive",
        fontSize: '48px',
        fontWeight: '400',
        letterSpacing: '1px',
        textShadow: '2px 2px 0 #000000',
      }}
    >
      GirlsHeartCalendars
    </h1>

    <h2
      style={{
        margin: '2px 0 0',
        color: '#ff1493',
        fontFamily: "'Quicksand', sans-serif",
        fontSize: '22px',
        fontWeight: '800',
        letterSpacing: '0.5px',
        textShadow: '1px 1px 0 #ffc1dc',
      }}
    >
      Course Planner
    </h2>

    <p
      style={{
        margin: '4px 0 10px',
        color: '#ffc1dc',
        fontFamily: "'Quicksand', sans-serif",
        fontSize: '14px',
        fontWeight: '600',
        letterSpacing: '0.5px',
      }}
    >
      {session.user.email}
    </p>
  </div>

  <button
    onClick={handleLogout}
    style={styles.logoutButton}
  >
    Log Out
  </button>
</header>

        <div style={styles.welcome}>
          <div>
            <h2
  style={{
    margin: 0,
    color: '#ff1493',
    fontFamily: "'Quicksand', sans-serif",
    fontSize: '26px',
    fontWeight: '800',
    letterSpacing: '0.5px',
    textShadow: '1px 1px 0 #ffc1dc',
  }}
>
  Your Courses 💎
</h2>
            <p
  style={{
    margin: '6px 0 0',
    color: '#ffd6e7',
    fontFamily: "'Quicksand', sans-serif",
    fontSize: '14px',
    fontWeight: '600',
    letterSpacing: '0.3px',
    textShadow: '0 0 6px rgba(255, 20, 147, 0.35)',
  }}
>
  Add your classes and keep track of everything due.
</p>
          </div>

          <button
            onClick={() => setShowCourseForm(!showCourseForm)}
            style={styles.button}
          >
            {showCourseForm ? 'Cancel' : '+ Add Course'}
          </button>
        </div>
 <div style={styles.viewToggle}>
  <button
    onClick={() => setView('list')}
    style={{
      ...styles.viewButton,
      ...(view === 'list' ? styles.activeViewButton : {}),
    }}
  >
    📋 Deadlines
  </button>

  <button
    onClick={() => setView('calendar')}
    style={{
      ...styles.viewButton,
      ...(view === 'calendar' ? styles.activeViewButton : {}),
    }}
  >
    📅 Calendar
  </button>
</div>       
  {view === 'list' && (
  <div style={styles.deadlineSection}>
  <div style={styles.deadlineHeader}>
    <div>
     <h2
  style={{
    margin: 0,
    color: '#ff1493',
    fontFamily: "'Quicksand', sans-serif",
    fontSize: '26px',
    fontWeight: '800',
    letterSpacing: '0.5px',
    textShadow: '1px 1px 0 #ffc1dc',
  }}
>
  📅 Upcoming Deadlines
</h2>

<p
  style={{
    margin: '6px 0 0',
    color: '#ffd6e7',
    fontFamily: "'Quicksand', sans-serif",
    fontSize: '14px',
    fontWeight: '600',
    letterSpacing: '0.3px',
    textShadow: '0 0 6px rgba(255, 20, 147, 0.25)',
  }}
>
  Stay on top of what's due next.
</p>
    </div>
  </div>

  {upcomingAssignments.length === 0 ? (
    <div style={styles.noDeadlines}>
      <p>🎉 You're all caught up!</p>
      <span>No upcoming deadlines.</span>
    </div>
  ) : (
    <div style={styles.deadlineList}>
      {upcomingAssignments.slice(0, 8).map((assignment) => (
        <div
          key={assignment.id}
          style={{
  ...styles.deadlineCard,
  borderLeft: `5px solid ${getDeadlineColor(
    assignment.due_date
  )}`,
}}
        >
          <div
  style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: '3px',
  }}
>
  <strong
    style={{
      color: '#ff1493',
      fontFamily: "'Quicksand', sans-serif",
      fontSize: '14px',
      fontWeight: '800',
    }}
  >
    {getDeadlineLabel(assignment.due_date)}
  </strong>

  {assignment.due_time && (
    <span
      style={{
        color: '#ffd6e7',
        fontFamily: "'Quicksand', sans-serif",
        fontSize: '12px',
        fontWeight: '600',
      }}
    >
      {formatTime(assignment.due_time)}
    </span>
  )}
</div>

          <div style={styles.deadlineInfo}>
            <h3
  style={{
    margin: 0,
    color: '#ffd6e7',
    fontFamily: "'Quicksand', sans-serif",
    fontSize: '17px',
    fontWeight: '700',
  }}
>
  {assignment.title}
</h3>

            <p
  style={{
    margin: '5px 0 0',
    color: '#ffc1dc',
    fontFamily: "'Quicksand', sans-serif",
    fontSize: '13px',
    fontWeight: '600',
  }}
>
  {assignment.courses?.name}

  {assignment.courses?.code &&
    ` • ${assignment.courses.code}`}
</p>

            <span
  style={{
    ...styles.assignmentType,
    color: '#ffc1dc',
    fontFamily: "'Quicksand', sans-serif",
    fontWeight: '700',
  }}
>
  {assignment.type}
</span>
          </div>
        </div>
      ))}
    </div>
  )}
  </div>
)}
{view === 'calendar' && (
  <div style={styles.calendarSection}>
    <div style={styles.calendarHeader}>
      <button
        onClick={() =>
          setCalendarDate(
            new Date(
              calendarDate.getFullYear(),
              calendarDate.getMonth() - 1,
              1
            )
          )
        }
        style={styles.calendarNavButton}
      >
        ←
      </button>

      <h2>
        {calendarDate.toLocaleDateString(undefined, {
          month: 'long',
          year: 'numeric',
        })}
      </h2>

      <button
        onClick={() =>
          setCalendarDate(
            new Date(
              calendarDate.getFullYear(),
              calendarDate.getMonth() + 1,
              1
            )
          )
        }
        style={styles.calendarNavButton}
      >
        →
      </button>
    </div>

    <div style={styles.calendarGrid}>
      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(
        (day) => (
          <div key={day} style={styles.calendarDayName}>
            {day}
          </div>
        )
      )}

      {getCalendarDays(calendarDate).map((day, index) => {
        const dayAssignments = upcomingAssignments.filter(
          (assignment) =>
            assignment.due_date === day.date
        )

        return (
          <div
            key={index}
            style={{
              ...styles.calendarDay,
              opacity: day.currentMonth ? 1 : 0.4,
            }}
          >
            <strong>{day.day}</strong>

<button
  type="button"
  onClick={() => alert('OUTSIDE ASSIGNMENT TEST')}
  style={{
    background: 'red',
    color: 'white',
    padding: '20px',
    fontSize: '20px',
    position: 'relative',
    zIndex: 99999,
  }}
>
  TEST BUTTON
</button>
            {dayAssignments.map((assignment) => (
              <div
                key={assignment.id}
                style={{
  ...styles.calendarAssignment,
  borderLeft: `3px solid ${getDeadlineColor(
    assignment.due_date
  )}`,
  textDecoration: assignment.completed
    ? 'line-through'
    : 'none',
  color: assignment.completed
    ? '#999'
    : '#222',
}}
              >
                {assignment.title}
              </div>
            ))}
          </div>
        )
      })}
    </div>
  </div>
)}
{showCourseForm && (
          <form
            onSubmit={addCourse}
            style={styles.courseForm}
          >
            <h2>
  {editingCourse ? 'Edit Course' : 'Add a Course'}
</h2>

            <label style={styles.label}>
              Course Name *
            </label>

            <input
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              placeholder="Biology"
              required
              style={styles.input}
            /><label style={styles.formLabel}>Class Days</label>

<div style={styles.daysContainer}>
  {[
    ['M', 'Monday'],
    ['T', 'Tuesday'],
    ['W', 'Wednesday'],
    ['Th', 'Thursday'],
    ['F', 'Friday'],
    ['Sa', 'Saturday'],
    ['Su', 'Sunday'],
  ].map(([short, full]) => (
    <label key={short} style={styles.dayCheckbox}>
      <input
        type="checkbox"
        value={short}
        checked={courseDays.includes(short)}
        onChange={(e) => {
          if (e.target.checked) {
            setCourseDays([...courseDays, short])
          } else {
            setCourseDays(
              courseDays.filter((day) => day !== short)
            )
          }
        }}
      />
      {full}
    </label>
  ))}
</div>

<div style={styles.scheduleRow}>
  <div>
    <label style={styles.formLabel}>Start Time</label>
    <input
      type="time"
      value={startTime}
      onChange={(e) => setStartTime(e.target.value)}
      style={styles.input}
    />
  </div>

  <div>
    <label style={styles.formLabel}>End Time</label>
    <input
      type="time"
      value={endTime}
      onChange={(e) => setEndTime(e.target.value)}
      style={styles.input}
    />
  </div>
</div>

<label style={styles.formLabel}>Location</label>

<input
  type="text"
  placeholder="e.g. Science Building 204"
  value={location}
  onChange={(e) => setLocation(e.target.value)}
  style={styles.input}
/>
<label style={styles.formLabel}>Course Image</label>

<input
  type="file"
  accept="image/*"
  onChange={(e) => {
    setImageFile(e.target.files[0] || null)
  }}
  style={styles.input}
/>

            <label style={styles.label}>
              Course Code
            </label>

            <input
              value={courseCode}
              onChange={(e) => setCourseCode(e.target.value)}
              placeholder="BIO 101"
              style={styles.input}
            />

            <label style={styles.label}>
              Professor
            </label>

            <input
              value={professor}
              onChange={(e) => setProfessor(e.target.value)}
              placeholder="Dr. Smith"
              style={styles.input}
            />


            <button
              type="submit"
              style={styles.button}
            >
              {editingCourse ? 'Update Course' : 'Save Course'}
            </button>
          </form>
        )}

        {message && (
          <p style={styles.message}>
            {message}
          </p>
        )}

        <div style={styles.courseList}>

          {courses.length === 0 ? (

            <div style={styles.emptyState}>
              <h2>No courses yet</h2>

              <p>
                Click "+ Add Course" to add your first course.
              </p>
            </div>

          ) : (

            courses.map((course) => (
              <CourseCard
  key={course.id}
  course={course}
  onDelete={deleteCourse}
  onEdit={(course) => {
  setEditingCourse(course)
  setCourseName(course.name || '')
  setCourseCode(course.code || '')
  setProfessor(course.professor || '')

  setCourseDays(
    course.meeting_days
      ? course.meeting_days.split(',').map((day) => day.trim())
      : []
  )

  const times = (course.meeting_time || '').split(' - ')
  setStartTime(times[0] || '')
  setEndTime(times[1] || '')

  setLocation(course.location || '')
  setShowCourseForm(true)
}}
/>
            ))

          )}

        </div>

      </div>
    </div>
  )
}

function CourseCard({ course, onDelete, onEdit }) {
  console.log('COURSE IMAGE:', course.image_url)
  const [assignments, setAssignments] = useState([])
  const [showAssignmentForm, setShowAssignmentForm] = useState(false)
const [editingAssignment, setEditingAssignment] = useState(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState('Assignment')
  const [dueDate, setDueDate] = useState('')
  const [dueTime, setDueTime] = useState('')

  const [message, setMessage] = useState('')

  useEffect(() => {
    loadAssignments()
  }, [])
const completedAssignments = assignments.filter(
  (assignment) => assignment.completed
).length

const totalAssignments = assignments.length

const progress =
  totalAssignments === 0
    ? 0
    : Math.round(
        (completedAssignments / totalAssignments) * 100
      )
let progressStatus = 'Just getting started'

if (progress >= 100) {
  progressStatus = 'Course assignments complete'
} else if (progress >= 50) {
  progressStatus = 'Almost there'
} else if (progress > 0) {
  progressStatus = 'In progress'
}
  async function loadAssignments() {
    const { data, error } = await supabase
      .from('assignments')
      .select('*')
      .eq('course_id', course.id)
      .order('due_date', { ascending: true })

    if (error) {
      setMessage(error.message)
    } else {
      setAssignments(data || [])
    }
  }
async function addAssignment(e) {
  e.preventDefault()
  setMessage('')

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const assignmentData = {
    course_id: course.id,
    user_id: user.id,
    title,
    description,
    type,
    due_date: dueDate || null,
    due_time: dueTime || null,
  }

  if (editingAssignment) {
    const { data, error } = await supabase
      .from('assignments')
      .update(assignmentData)
      .eq('id', editingAssignment.id)
      .select()
      .single()

    if (error) {
      setMessage(error.message)
      return
    }

    setAssignments(
      assignments
        .map((assignment) =>
          assignment.id === editingAssignment.id
            ? data
            : assignment
        )
        .sort(
          (a, b) =>
            new Date(a.due_date || '9999-12-31') -
            new Date(b.due_date || '9999-12-31')
        )
    )
  } else {
    const { data, error } = await supabase
      .from('assignments')
      .insert(assignmentData)
      .select()
      .single()

    if (error) {
      setMessage(error.message)
      return
    }

    setAssignments(
      [...assignments, data].sort(
        (a, b) =>
          new Date(a.due_date || '9999-12-31') -
          new Date(b.due_date || '9999-12-31')
      )
    )
  }

  setTitle('')
  setDescription('')
  setType('Assignment')
  setDueDate('')
  setDueTime('')
  setEditingAssignment(null)
  setShowAssignmentForm(false)
}
 

  async function toggleComplete(assignment) {
    const { data, error } = await supabase
      .from('assignments')
      .update({
        completed: !assignment.completed,
      })
      .eq('id', assignment.id)
      .select()
      .single()

    if (error) {
      setMessage(error.message)
      return
    }
setAssignments(
  assignments.map((item) =>
    item.id === assignment.id ? data : item
  )
)
}

async function deleteAssignment(assignmentId) {
    const { error } = await supabase
      .from('assignments')
      .delete()
      .eq('id', assignmentId)

    if (error) {
      setMessage(error.message)
      return
    }

    setAssignments(
      assignments.filter(
        (assignment) => assignment.id !== assignmentId
      )
    )
    loadUpcomingAssignments()
  }

  return (
    <div style={styles.courseCard}>

     <div
  style={{
    ...styles.courseHeader,
    position: 'relative',
  }}
>

  <div>
    <h2 style={styles.courseTitle}>
      {course.name}
    </h2> 

  <div
  style={{
    color: '#ffc1dc',
    fontSize: '15px',
    fontWeight: '600',
    lineHeight: '1.6',
  }}
>
    {course.code && (
      <p>{course.code}</p>
    )}

    {course.professor && (
      <p>
        Professor: {course.professor}
      </p>
    )}

    {course.meeting_days && (
      <p>
        {course.meeting_days}

        {course.meeting_time &&
          ` • ${course.meeting_time}`}
      </p>
    )}

    {course.location && (
      <p>📍 {course.location}</p>
    )}
    {course.image_url && (
  <img
    src={course.image_url}
    alt={`${course.name} course`}
    style={{
      position: 'absolute',
      top: '0',
      right: '0',
      width: '80px',
      height: '80px',
      objectFit: 'cover',
      borderRadius: '16px',
      border: '3px solid #ff69b4',
    }}
  />
)}
  </div>
</div>
<div
  style={{
    marginTop: '15px',
    marginBottom: '10px',
  }}
>
  <div
    style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '6px',
      color: '#ff69b4',
      fontSize: '14px',
      fontWeight: '700',
    }}
  >
    <span>Progress</span>

    <span>
      {completedAssignments} of {totalAssignments} completed
    </span>
  </div>

  <div
    style={{
      width: '100%',
      height: '10px',
      backgroundColor: '#ffe4ef',
      borderRadius: '999px',
      overflow: 'hidden',
    }}
  >
    <div
      style={{
        width: `${progress}%`,
        height: '100%',
        backgroundColor: '#ff69b4',
        borderRadius: '999px',
        transition: 'width 0.3s ease',
      }}
    />
  </div>

  <div
    style={{
      textAlign: 'right',
      marginTop: '4px',
      color: '#ff1493',
      fontSize: '13px',
      fontWeight: '700',
    }}
  >
    {progress}%
  </div>
  <div
  style={{
    textAlign: 'right',
    marginTop: '3px',
    color: '#ffc1dc',
    fontSize: '13px',
    fontWeight: '600',
  }}
>
  {progressStatus}
</div>
</div>
      <div
  style={{
    display: 'flex',
    gap: '8px',
    marginRight: course.image_url ? '95px' : '0',
  }}
>
  
  <button
    type="button"
    onClick={() => onEdit(course)}
    style={styles.editButton}
  >
    ✏️ Edit
  </button>

  <button
    onClick={() => onDelete(course.id)}
    style={styles.deleteButton}
  >
    Delete
  </button>

</div>

      </div>

      <div style={styles.assignmentSection}>

        <div style={styles.assignmentHeader}>

          <h3
  style={{
    color: '#ff1493',
    fontFamily: "'Quicksand', sans-serif",
    fontWeight: '800',
  }}
>
  Assignments & Activities
</h3>

          <button
            
            style={styles.smallButton}
          >
            {showAssignmentForm
              ? 'Cancel'
              : '+ Add Assignment'}
          </button>

        </div>

        {showAssignmentForm && (

          <form
            onSubmit={addAssignment}
            style={styles.assignmentForm}
          >
   <h3>
      {editingAssignment ? 'Edit Assignment' : 'Add Assignment'}
    </h3>

            <label style={styles.label}>
              Title *
            </label>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Read Chapter 1"
              required
              style={styles.input}
            />

            <label style={styles.label}>
              Type
            </label>

            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              style={styles.input}
            >
              <option>Assignment</option>
              <option>Homework</option>
              <option>Quiz</option>
              <option>Exam</option>
              <option>Project</option>
              <option>Reading</option>
              <option>Lab</option>
              <option>Other</option>
            </select>

            <label style={styles.label}>
              Description
            </label>

            <textarea
              value={description}
              onChange={(e) =>
                setDescription(e.target.value)
              }
              placeholder="What do you need to do?"
              style={styles.textarea}
            />

            <label style={styles.label}>
              Due Date
            </label>

            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              style={styles.input}
            />

            <label style={styles.label}>
              Due Time
            </label>

            <input
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              style={styles.input}
            />

           <button
  type="submit"
  style={styles.smallButton}
>
  {editingAssignment ? 'Update Assignment' : 'Save Assignment'}
</button>
</form>
)}

        {message && (
          <p style={styles.message}>
            {message}
          </p>
        )}

        {assignments.length === 0 ? (

          <p style={styles.noAssignments}>
            No assignments yet.
          </p>

        ) : (

          <div style={styles.assignmentList}>

           {assignments.map((assignment) => (

  <div
    key={assignment.id}
    style={styles.assignmentCard}
  >

    <div style={styles.assignmentMain}>

      <input
        type="checkbox"
        checked={assignment.completed}
        onChange={() =>
          toggleComplete(assignment)
        }
        style={styles.checkbox}
      />

      <div>

        <h4
          style={{
            ...styles.assignmentTitle,
            textDecoration:
              assignment.completed
                ? 'line-through'
                : 'none',
            color:
              assignment.completed
                ? '#999'
                : '#ffffff',
          }}
        >
          {assignment.title}
        </h4>

        <p style={styles.assignmentMeta}>
          {assignment.type}

          {assignment.due_date &&
            ` • Due ${formatDate(
              assignment.due_date
            )}`}

          {assignment.due_time &&
            ` at ${formatTime(
              assignment.due_time
            )}`}
        </p>

        {assignment.description && (
          <p>
            {assignment.description}
          </p>
        )}

      </div>

    </div>

    <div
      style={{
        display: 'flex',
        gap: '8px',
        alignItems: 'center',
      }}
    >

      <button
  type="button"
  onClick={() => {
    setEditingAssignment(assignment)
    setTitle(assignment.title || '')
    setDescription(assignment.description || '')
    setType(assignment.type || 'Assignment')
    setDueDate(assignment.due_date || '')
    setDueTime(assignment.due_time || '')
    setShowAssignmentForm(true)
  }}
  style={styles.editButton}
>
  ✏️ Edit
</button>

      <button
        type="button"
        onClick={() =>
          deleteAssignment(assignment.id)
        }
        style={styles.deleteAssignmentButton}
      >
        Delete
      </button>

    </div>

  </div>

))}

          </div>
        )}

      </div>
    </div>
  )
}

function getCalendarDays(date) {
  const year = date.getFullYear()
  const month = date.getMonth()

  const firstDay = new Date(year, month, 1)
  const startDay = firstDay.getDay()

  const daysInMonth = new Date(
    year,
    month + 1,
    0
  ).getDate()

  const previousMonthDays = new Date(
    year,
    month,
    0
  ).getDate()

  const days = []

  for (let i = startDay - 1; i >= 0; i--) {
    const dayNumber = previousMonthDays - i

    const previousMonth = month === 0 ? 11 : month - 1
    const previousYear = month === 0 ? year - 1 : year

    days.push({
      day: dayNumber,
      date: `${previousYear}-${String(
        previousMonth + 1
      ).padStart(2, '0')}-${String(dayNumber).padStart(
        2,
        '0'
      )}`,
      currentMonth: false,
    })
  }

  for (let day = 1; day <= daysInMonth; day++) {
    days.push({
      day,
      date: `${year}-${String(month + 1).padStart(
        2,
        '0'
      )}-${String(day).padStart(2, '0')}`,
      currentMonth: true,
    })
  }

  let nextDay = 1

  while (days.length < 42) {
    const nextMonth = month === 11 ? 0 : month + 1
    const nextYear = month === 11 ? year + 1 : year

    days.push({
      day: nextDay,
      date: `${nextYear}-${String(
        nextMonth + 1
      ).padStart(2, '0')}-${String(nextDay).padStart(
        2,
        '0'
      )}`,
      currentMonth: false,
    })

    nextDay++
  }

  return days
}
function getDeadlineColor(dateString) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const dueDate = new Date(`${dateString}T00:00:00`)
  dueDate.setHours(0, 0, 0, 0)

  const difference = Math.round(
    (dueDate - today) / (1000 * 60 * 60 * 24)
  )

  if (difference <= 0) {
  return '#ff1493' // hot pink
}

if (difference === 1) {
  return '#ff69b4' // medium pink
}

if (difference <= 7) {
  return '#ffc1dc' // light pastel pink
}

return '#ffffff' // white
}
function getDeadlineLabel(dateString) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const dueDate = new Date(`${dateString}T00:00:00`)
  dueDate.setHours(0, 0, 0, 0)

  const difference = Math.round(
    (dueDate - today) / (1000 * 60 * 60 * 24)
  )

  if (difference === 0) {
    return 'TODAY'
  }

  if (difference === 1) {
    return 'TOMORROW'
  }

  if (difference === -1) {
    return 'YESTERDAY'
  }

  return dueDate.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}
function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`)

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatTime(timeString) {
  const [hours, minutes] = timeString.split(':')
  const date = new Date()

  date.setHours(Number(hours), Number(minutes))

  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

const styles = {
  calendarSection: {
    marginTop: '25px',
    padding: '25px',
    backgroundColor: '#fff0f8',
    borderRadius: '14px',
    border: '1px solid #f3b6d8',
  },

  calendarHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '20px',
  },

  calendarNavButton: {
    width: '40px',
    height: '40px',
    border: '1px solid #ddd',
    backgroundColor: 'white',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '20px',
  },

  calendarGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gap: '6px',
  },

  calendarDayName: {
    textAlign: 'center',
    fontWeight: '700',
    color: '#666',
    padding: '8px',
  },

  calendarDay: {
    minHeight: '90px',
    backgroundColor: 'white',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    padding: '8px',
    overflow: 'hidden',
  },

  calendarAssignment: {
    marginTop: '6px',
    padding: '5px',
    backgroundColor: '#eef2ff',
    borderRadius: '4px',
    fontSize: '11px',
    overflow: 'hidden',
    whiteSpace: 'nowrap',
    textOverflow: 'ellipsis',
  },
  page: {
  minHeight: '100vh',
  background: 'linear-gradient(135deg, #fff0f8 0%, #ff69b4 55%, #3a2418 100%)',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'flex-start',
  fontFamily: 'Arial, sans-serif',
  padding: '30px 20px',
  boxSizing: 'border-box',
},

  center: {
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    fontFamily: 'Arial, sans-serif',
  },

  authCard: {
    width: '100%',
    maxWidth: '420px',
    backgroundColor: 'white',
    padding: '40px',
    borderRadius: '16px',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.08)',
    boxSizing: 'border-box',
  },
title: {
  marginBottom: '8px',
  color: '#ff1493',
  fontFamily: "'Great Vibes', cursive",
  fontSize: '42px',
  fontWeight: '400',
  textShadow: '2px 2px 0 #ffffff',
},

  subtitle: {
    color: '#666',
    marginBottom: '30px',
  },

  label: {
    display: 'block',
    marginBottom: '6px',
    marginTop: '18px',
    fontWeight: '600',
  },

  input: {
    width: '100%',
    padding: '12px',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '16px',
    boxSizing: 'border-box',
  },

  textarea: {
    width: '100%',
    minHeight: '80px',
    padding: '12px',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '16px',
    boxSizing: 'border-box',
    resize: 'vertical',
  },

 button: {
  width: '100%',
  marginTop: '24px',
  padding: '13px',
  background: 'linear-gradient(135deg, #ff4fb3 0%, #ff1493 100%)',
  color: 'white',
  border: '2px solid #ffffff',
  borderRadius: '12px',
  fontSize: '16px',
  fontWeight: '700',
  cursor: 'pointer',
  boxShadow: '0 5px 14px rgba(255, 20, 147, 0.35)',
  textShadow: '1px 1px 2px rgba(150, 60, 120, 0.3)',
},

  smallButton: {
  padding: '9px 14px',
  backgroundColor: '#ff1493',
  color: '#ffffff',
  border: '2px solid #ffc1dc',
  borderRadius: '9px',
  fontSize: '14px',
  fontWeight: '800',
  cursor: 'pointer',
  boxShadow: '3px 3px 0 #3a2418',
},

  message: {
    marginTop: '16px',
    color: '#b91c1c',
  },
editButton: {
  padding: '6px 10px',
  backgroundColor: '#ffc1dc',
  color: '#7a294f',
  border: 'none',
  borderRadius: '8px',
  cursor: 'pointer',
  fontWeight: '700',
},
  linkButton: {
    marginTop: '20px',
    border: 'none',
    background: 'none',
    color: '#4f46e5',
    cursor: 'pointer',
    width: '100%',
  },

  dashboard: {

  width: '100%',

  maxWidth: '1000px',

  minHeight: '600px',

  backgroundColor: '#1a1215',

  borderRadius: '18px',

  border: '3px solid #ff1493',

  padding: '30px',

  boxSizing: 'border-box',

  boxShadow: '0 12px 35px rgba(0, 0, 0, 0.35)',
},
header: {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  borderBottom: '2px solid #ff1493',
  paddingBottom: '20px',
  position: 'relative',
},

  logoutButton: {
    padding: '10px 16px',
    border: '1px solid #ddd',
    backgroundColor: 'white',
    borderRadius: '8px',
    cursor: 'pointer',
  },

  welcome: {
    marginTop: '30px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '20px',
  },

  courseForm: {
    marginTop: '25px',
    padding: '25px',
    backgroundColor: '#f8f9ff',
    borderRadius: '12px',
  },

  courseList: {
    marginTop: '30px',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },

courseCard: {

  padding: '22px',

  backgroundColor: '#24181b',

  border: '3px solid #fff4f7',

  borderRadius: '18px',

  boxShadow: '6px 6px 0 #ff1493',

},

  courseHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '20px',
  },

  courseTitle: {
  marginTop: 0,
  marginBottom: '8px',
  color: '#ff1493',
  fontSize: '24px',
  fontWeight: '900',
  letterSpacing: '0.5px',
  textShadow: '1px 1px 0 #000000',
},

  deleteButton: {
    padding: '8px 12px',
    backgroundColor: '#fee2e2',
    color: '#b91c1c',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
  },

  emptyState: {
    marginTop: '30px',
    padding: '40px',
    backgroundColor: '#f8f9ff',
    borderRadius: '12px',
    textAlign: 'center',
  },

  assignmentSection: {
    marginTop: '25px',
    paddingTop: '20px',
    borderTop: '1px solid #eee',
  },

  assignmentHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '15px',
  },

  assignmentForm: {
    marginTop: '20px',
    padding: '20px',
    backgroundColor: '#f8f9ff',
    borderRadius: '10px',
  },

  noAssignments: {
    color: '#888',
    marginTop: '20px',
  },

  assignmentList: {
    marginTop: '15px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },

  assignmentCard: {

  display: 'flex',

  justifyContent: 'space-between',

  alignItems: 'center',

  gap: '15px',

  padding: '15px',

  backgroundColor: '#302024',

  border: '2px solid #ffc1dc',

  borderRadius: '12px',

  boxShadow: '3px 3px 0 #ff1493',

},

  assignmentMain: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
  },

  checkbox: {
    marginTop: '4px',
    width: '18px',
    height: '18px',
    cursor: 'pointer',
  },

  assignmentTitle: {

  margin: 0,

  fontSize: '17px',

  color: '#ffffff',

  fontWeight: '900',

  textShadow: '1px 1px 0 #000000',

},

  assignmentMeta: {

  color: '#ffc1dc',

  fontSize: '14px',

  margin: '5px 0',

  fontWeight: '600',

},

  deleteAssignmentButton: {

  padding: '6px 10px',

  backgroundColor: 'transparent',

  color: '#fff4f7',

  border: 'none',

  cursor: 'pointer',

  fontWeight: '700',

},
}
export default App