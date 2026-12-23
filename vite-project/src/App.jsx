import { useCallback, useEffect, useState } from 'react';
import './App.css';
import Login from './components/Login/Login';
import Dashboard from './components/Dashboard/Dashboard';
import FindTeacher from './components/FindTeacher/FindTeacher';
import TeacherDashboard from './components/TeacherPortal/TeacherDashboard';
import {
  VitLogo,
  StudentAvatarSvg,
  TopProfileIcon,
  TopHomeIcon,
  TopGaugeIcon,
  TopHelpIcon,
  TopNoticesIcon,
  TopBellIcon,
  TopExpandIcon,
  VisionTargetIcon,
  MissionRocketIcon,
  OrgBuildingIcon,
  HeadsetIcon,
  ModuleIllustration,
} from './components/ModuleIcons';
import {
  SearchIcon,
  XIcon,
  CheckCircleIcon,
  AlertCircleIcon,
} from './components/Icons';

const BOOKINGS_STORAGE_KEY = 'vierp_doubt_bookings_v1';
const SESSION_STORAGE_KEY = 'vierp_session_v1';

function loadInitialBookings() {
  try {
    const raw = window.localStorage.getItem(BOOKINGS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function loadInitialSession() {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getInitials(name = 'User') {
  return name
    .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s*/i, '')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function App() {
  const [session, setSession] = useState(loadInitialSession); // null | { role: 'student', ... } | { role: 'faculty', ... }
  const [studentView, setStudentView] = useState('dashboard'); // 'dashboard' | 'find-teacher' | 'timetable'
  const [searchQuery, setSearchQuery] = useState('');

  const [visionOpen, setVisionOpen] = useState(true);
  const [missionOpen, setMissionOpen] = useState(true);

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [previewModule, setPreviewModule] = useState(null);

  const [teachers, setTeachers] = useState([]);
  const [teachersLoading, setTeachersLoading] = useState(true);
  const [teachersError, setTeachersError] = useState('');

  const [schedule, setSchedule] = useState([]);
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [scheduleError, setScheduleError] = useState('');

  const [doubtBookings, setDoubtBookings] = useState(loadInitialBookings);
  const [bookingTeacher, setBookingTeacher] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((type, text) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.text === text ? null : prev));
    }, 3200);
  }, []);

  const refreshLiveData = useCallback(async (showSpinner = false) => {
    if (showSpinner) {
      setTeachersLoading(true);
      setScheduleLoading(true);
    }
    try {
      const [tRes, sRes] = await Promise.all([
        fetch('/api/teachers/status'),
        fetch('/api/teacher/schedule'),
      ]);
      if (!tRes.ok) throw new Error(`Status HTTP ${tRes.status}`);
      if (!sRes.ok) throw new Error(`Schedule HTTP ${sRes.status}`);
      const [tData, sData] = await Promise.all([tRes.json(), sRes.json()]);
      setTeachers(Array.isArray(tData) ? tData : []);
      setSchedule(Array.isArray(sData) ? sData : []);
      setTeachersError('');
      setScheduleError('');
    } catch (err) {
      console.error('Error syncing live ERP data:', err);
      setTeachersError(
        'Error loading teacher availability. Ensure backend is running on port 3001.'
      );
      setScheduleError(
        'Error loading schedule. Ensure backend is running on port 3001.'
      );
    } finally {
      setTeachersLoading(false);
      setScheduleLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    Promise.all([
      fetch('/api/teachers/status').then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      }),
      fetch('/api/teacher/schedule').then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      }),
    ])
      .then(([tData, sData]) => {
        if (!active) return;
        setTeachers(Array.isArray(tData) ? tData : []);
        setSchedule(Array.isArray(sData) ? sData : []);
      })
      .catch((err) => {
        console.error('Error fetching ERP data:', err);
        if (!active) return;
        setTeachersError(
          'Error loading teacher availability. Ensure backend is running on port 3001.'
        );
        setScheduleError(
          'Error loading schedule. Ensure backend is running on port 3001.'
        );
      })
      .finally(() => {
        if (!active) return;
        setTeachersLoading(false);
        setScheduleLoading(false);
      });

    // Subtle polling so student Find Your Teacher stays synced with faculty updates
    const interval = window.setInterval(() => {
      Promise.all([
        fetch('/api/teachers/status').then((r) => (r.ok ? r.json() : null)),
        fetch('/api/teacher/schedule').then((r) => (r.ok ? r.json() : null)),
      ])
        .then(([tData, sData]) => {
          if (!active) return;
          if (Array.isArray(tData)) setTeachers(tData);
          if (Array.isArray(sData)) setSchedule(sData);
        })
        .catch(() => {});
    }, 15000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        BOOKINGS_STORAGE_KEY,
        JSON.stringify(doubtBookings)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [doubtBookings]);

  useEffect(() => {
    try {
      if (session) {
        window.sessionStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify(session)
        );
      } else {
        window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [session]);

  const closeMenus = () => {
    setNotifOpen(false);
    setProfileOpen(false);
  };

  const handleLogin = (newSession) => {
    setSession(newSession);
    setStudentView('dashboard');
    setSearchQuery('');
    closeMenus();
    refreshLiveData(false);
    notify(
      'success',
      newSession.role === 'faculty'
        ? `Signed in as ${newSession.name} (Faculty Portal).`
        : `Signed in as ${newSession.name} (Student Dashboard).`
    );
  };

  const handleLogout = () => {
    setSession(null);
    setStudentView('dashboard');
    setSearchQuery('');
    closeMenus();
  };

  const navigateStudent = (nextView) => {
    setStudentView(nextView);
    closeMenus();
    if (nextView === 'find-teacher' || nextView === 'timetable') {
      refreshLiveData(false);
    }
  };

  const handleSelectModule = (mod) => {
    if (mod.live) {
      navigateStudent(mod.id);
    } else {
      setPreviewModule(mod);
    }
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleScheduleCreated = (newSlot) => {
    setSchedule((prev) => [...prev, newSlot]);
    setTeachers((prev) =>
      prev.map((t) => {
        const matches =
          (t.teacherCode || '').toUpperCase() ===
            (newSlot.teacherId || '').toUpperCase() ||
          String(t.id) === String(newSlot.teacherId);
        if (!matches) return t;
        return {
          ...t,
          scheduledLectures: [...(t.scheduledLectures || []), newSlot],
        };
      })
    );
  };

  const handleScheduleDeleted = (slotId) => {
    setSchedule((prev) => prev.filter((s) => s.id !== slotId));
    setTeachers((prev) =>
      prev.map((t) => ({
        ...t,
        scheduledLectures: (t.scheduledLectures || []).filter(
          (l) => l.id !== slotId
        ),
      }))
    );
  };

  const handleTeacherUpdated = (updatedTeacher) => {
    setTeachers((prev) =>
      prev.map((t) => (t.id === updatedTeacher.id ? updatedTeacher : t))
    );
  };

  const handleSubmitBooking = (e) => {
    e.preventDefault();
    if (!bookingTeacher || !session) return;
    const fd = new FormData(e.currentTarget);
    const entry = {
      id: Date.now().toString(36),
      teacherId: bookingTeacher.id,
      teacherName: bookingTeacher.name,
      room: bookingTeacher.room,
      studentName: fd.get('studentName').toString().trim(),
      preferredTime: fd.get('preferredTime').toString().trim(),
      topic: fd.get('topic').toString().trim(),
    };
    setDoubtBookings((prev) => [entry, ...prev]);
    setBookingTeacher(null);
    notify('success', `Doubt request saved for ${entry.teacherName}.`);
  };

  // Unauthenticated: show Student / Faculty login screen
  if (!session) {
    return (
      <>
        <Login teachers={teachers} onLogin={handleLogin} />
        {toast && (
          <div className={`vierp-toast ${toast.type}`} role="status">
            {toast.type === 'success' ? (
              <CheckCircleIcon size={16} />
            ) : (
              <AlertCircleIcon size={16} />
            )}
            <span>{toast.text}</span>
          </div>
        )}
      </>
    );
  }

  const freeCount = teachers.filter((t) => t.isFree).length;
  const notifTotal = freeCount + schedule.length;

  // ==========================
  // FACULTY-ONLY LOGIN PORTAL
  // ==========================
  if (session.role === 'faculty') {
    return (
      <div className="vierp-app">
        <header className="vierp-topbar">
          <div className="topbar-brand" style={{ cursor: 'default' }}>
            <VitLogo />
            <span className="topbar-brand-name">
              Vishwakarma Institute of Technology,Pune &mdash; Faculty Portal
            </span>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="vierp-btn vierp-btn-outline"
              onClick={handleLogout}
            >
              Sign Out
            </button>
            <div className="vp-avatar-btn" title={session.name}>
              {getInitials(session.name)}
            </div>
          </div>
        </header>

        <div className="student-ribbon">
          <div className="student-identity">
            <span className="student-photo">
              <StudentAvatarSvg />
            </span>
            <span className="student-name">{session.name}</span>
            <span className="status-active-pill">
              <span className="dot dot-active" />
              Faculty
            </span>
          </div>
          <span className="student-meta">
            Faculty ID: {session.teacherCode}
          </span>
          <span className="student-meta">
            {session.subject} &bull; Cabin {session.room}
          </span>
        </div>

        <main
          style={{
            flex: 1,
            padding: '20px 18px 40px',
            background: '#f5f6fa',
          }}
        >
          <div style={{ maxWidth: 1260, margin: '0 auto' }}>
            <TeacherDashboard
              teachers={teachers}
              schedule={schedule}
              loading={scheduleLoading}
              error={scheduleError}
              facultyUser={session}
              onScheduleCreated={handleScheduleCreated}
              onScheduleDeleted={handleScheduleDeleted}
              onTeacherUpdated={handleTeacherUpdated}
              onNotify={notify}
            />
          </div>
        </main>

        {toast && (
          <div className={`vierp-toast ${toast.type}`} role="status">
            {toast.type === 'success' ? (
              <CheckCircleIcon size={16} />
            ) : (
              <AlertCircleIcon size={16} />
            )}
            <span>{toast.text}</span>
          </div>
        )}
      </div>
    );
  }

  // ==========================
  // STUDENT LOGIN DASHBOARD (Exact screenshot layout)
  // ==========================
  const searchPlaceholder =
    studentView === 'find-teacher'
      ? 'Search Faculty, Subject, Room, or Scheduled Day'
      : 'Search Module';

  return (
    <div className="vierp-app">
      {/* Row 1: Top Institute Navbar */}
      <header className="vierp-topbar">
        <button
          type="button"
          className="topbar-brand"
          onClick={() => navigateStudent('dashboard')}
          title="Go to Student Dashboard"
        >
          <VitLogo />
          <span className="topbar-brand-name">
            Vishwakarma Institute of Technology,Pune
          </span>
        </button>

        <div className="topbar-right">
          <span className="net-speed-badge" title="Connection status">
            4G <span className="bolt">&#9889;</span> 1.9 Mbps
          </span>

          <div className="topbar-icons">
            <button
              type="button"
              className="topbar-icon-btn hide-sm"
              onClick={() => {
                setProfileOpen((p) => !p);
                setNotifOpen(false);
              }}
              title="Student Profile"
              aria-label="Profile"
            >
              <TopProfileIcon />
            </button>

            <button
              type="button"
              className={`topbar-icon-btn ${
                studentView === 'dashboard' ? 'active' : ''
              }`}
              onClick={() => navigateStudent('dashboard')}
              title="Home / Modules"
              aria-label="Home"
            >
              <TopHomeIcon />
            </button>

            <button
              type="button"
              className={`topbar-icon-btn hide-sm ${
                studentView === 'find-teacher' ? 'active' : ''
              }`}
              onClick={() => navigateStudent('find-teacher')}
              title="Find Your Teacher"
              aria-label="Find Your Teacher"
            >
              <TopGaugeIcon />
            </button>

            <button
              type="button"
              className="topbar-icon-btn hide-sm"
              onClick={() => setSupportOpen(true)}
              title="Help & Support"
              aria-label="Help"
            >
              <TopHelpIcon />
            </button>

            <button
              type="button"
              className="topbar-icon-btn hide-sm"
              onClick={() => {
                setNotifOpen((p) => !p);
                setProfileOpen(false);
              }}
              title="Faculty Updates"
              aria-label="Updates"
            >
              <TopNoticesIcon />
              {notifTotal > 0 && (
                <span className="icon-mini-dot">{notifTotal}</span>
              )}
            </button>

            <div className="popover-anchor">
              <button
                type="button"
                className="topbar-icon-btn"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileOpen(false);
                }}
                title="Notifications"
                aria-label="Notifications"
              >
                <TopBellIcon />
              </button>

              {notifOpen && (
                <div className="vierp-popover" role="menu">
                  <div className="popover-head">
                    <span>Notifications ({notifTotal})</span>
                    <button
                      type="button"
                      className="modal-close-btn"
                      style={{ width: 22, height: 22 }}
                      onClick={() => setNotifOpen(false)}
                      aria-label="Close"
                    >
                      <XIcon size={13} />
                    </button>
                  </div>
                  <div className="popover-list">
                    <div className="popover-item">
                      <strong>{freeCount} teachers currently free</strong>
                      <span>Open Find Your Teacher to check room numbers.</span>
                    </div>
                    {schedule.slice(-3).reverse().map((s) => (
                      <div key={s.id} className="popover-item">
                        <strong>
                          Updated Lecture: {s.subject} (Class {s.classId})
                        </strong>
                        <span>
                          {s.teacherName || s.teacherId} &bull; {s.day} at{' '}
                          {s.startTime}
                        </span>
                      </div>
                    ))}
                    {schedule.length === 0 && (
                      <div className="popover-item">
                        <span>No faculty schedule updates yet.</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="topbar-icon-btn hide-sm"
              onClick={handleToggleFullscreen}
              title="Toggle Fullscreen"
              aria-label="Toggle Fullscreen"
            >
              <TopExpandIcon />
            </button>

            <div className="popover-anchor">
              <button
                type="button"
                className="vp-avatar-btn"
                onClick={() => {
                  setProfileOpen((p) => !p);
                  setNotifOpen(false);
                }}
                title="Student Account"
                aria-label="Account menu"
              >
                {getInitials(session.name)}
              </button>

              {profileOpen && (
                <div className="vierp-popover" role="menu">
                  <div className="popover-head">
                    <span>{session.name}</span>
                    <span className="status-active-pill">
                      <span className="dot dot-active" /> Active
                    </span>
                  </div>
                  <div className="popover-item">
                    <span>Registration No: {session.regNo}</span>
                  </div>
                  <button
                    type="button"
                    className="popover-action"
                    onClick={() => navigateStudent('find-teacher')}
                  >
                    <span>Find Your Teacher</span>
                    <span className="vierp-badge vierp-badge-success">
                      {freeCount} Free
                    </span>
                  </button>
                  <button
                    type="button"
                    className="popover-action"
                    onClick={() => navigateStudent('timetable')}
                  >
                    <span>My Time Table</span>
                  </button>
                  <button
                    type="button"
                    className="popover-action"
                    style={{ color: '#b91c1c', fontWeight: 600 }}
                    onClick={handleLogout}
                  >
                    <span>Sign Out / Switch Login</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Row 2: Secondary Student Info Ribbon */}
      <div className="student-ribbon">
        <div className="student-identity">
          <span className="student-photo">
            <StudentAvatarSvg />
          </span>
          <span className="student-name">{session.name}</span>
          <span className="status-active-pill">
            <span className="dot dot-active" />
            Active
          </span>
        </div>

        <span className="student-meta">Registration No: {session.regNo}</span>
        <span className="student-meta">{session.branch}</span>
      </div>

      {/* Row 3: Centered Underline Search Module */}
      <div className="module-search-strip">
        <div className="underline-search">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
          />
          <span className="underline-search-icon" aria-hidden="true">
            <SearchIcon size={17} />
          </span>
        </div>
      </div>

      {/* Main Two-Column Content */}
      <main className="vierp-workspace">
        <section className="workspace-left">
          {studentView === 'dashboard' && (
            <Dashboard
              searchQuery={searchQuery}
              teachers={teachers}
              schedule={schedule}
              onSelectModule={handleSelectModule}
              onClearSearch={() => setSearchQuery('')}
            />
          )}

          {studentView === 'find-teacher' && (
            <FindTeacher
              teachers={teachers}
              loading={teachersLoading}
              error={teachersError}
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery('')}
              onRefresh={() => refreshLiveData(true)}
              onBookDoubt={setBookingTeacher}
              doubtBookings={doubtBookings}
              onBack={() => navigateStudent('dashboard')}
            />
          )}

          {studentView === 'timetable' && (
            <TeacherDashboard
              teachers={teachers}
              schedule={schedule}
              loading={scheduleLoading}
              error={scheduleError}
              onBack={() => navigateStudent('dashboard')}
              timetableOnly
            />
          )}
        </section>

        {/* Right Panel: Vision & Mission Accordions */}
        <aside className="workspace-right" aria-label="Institute information">
          <div className="accordion-card">
            <button
              type="button"
              className="accordion-header"
              onClick={() => setVisionOpen((prev) => !prev)}
              aria-expanded={visionOpen}
            >
              <span className="accordion-title">
                <VisionTargetIcon />
                Vision
              </span>
              <svg
                className={`accordion-chevron ${visionOpen ? '' : 'closed'}`}
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="18 15 12 9 6 15" />
              </svg>
            </button>
            {visionOpen && (
              <div className="accordion-body">
                <div className="org-row">
                  <OrgBuildingIcon />
                  Organization
                </div>
                <p>
                  <strong>1.</strong> &ldquo;To be globally acclaimed Institute
                  in Technical Education and Research for holistic
                  Socio-economic development&rdquo;.
                </p>
              </div>
            )}
          </div>

          <div className="accordion-card">
            <button
              type="button"
              className="accordion-header"
              onClick={() => setMissionOpen((prev) => !prev)}
              aria-expanded={missionOpen}
            >
              <span className="accordion-title">
                <MissionRocketIcon />
                Mission
              </span>
              <svg
                className={`accordion-chevron ${missionOpen ? '' : 'closed'}`}
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="18 15 12 9 6 15" />
              </svg>
            </button>
            {missionOpen && (
              <div className="accordion-body">
                <div className="org-row">
                  <OrgBuildingIcon />
                  Organization
                </div>
                <p>
                  <strong>1.</strong> To ensure that 100% students are
                  employable and employed in Industry, Higher Studies, become
                  Entrepreneurs, Civil / Defense Services / Govt. Jobs and other
                  areas like Sports and Theatre.
                </p>
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* Floating Bottom-Left Support Pill */}
      <button
        type="button"
        className="floating-support-btn"
        onClick={() => setSupportOpen(true)}
      >
        <HeadsetIcon />
        Support
      </button>

      {/* Preview Modal for UI-only Student VIERP modules */}
      {previewModule && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewModule(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-wave-header">
              <h3>{previewModule.title}</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setPreviewModule(null)}
                aria-label="Close"
              >
                <XIcon size={16} />
              </button>
            </div>
            <div
              className="modal-body"
              style={{ textAlign: 'center', alignItems: 'center' }}
            >
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',
                  border: '1.5px solid #cbd5e1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#ffffff',
                }}
              >
                <ModuleIllustration id={previewModule.icon} />
              </div>
              <p style={{ fontSize: 13, color: 'var(--vierp-text-secondary)' }}>
                This module is part of the student ERP dashboard layout. The
                live student modules are <strong>Find Your Teacher</strong> and{' '}
                <strong>My Time Table</strong> (updated by faculty from Faculty
                Login).
              </p>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="vierp-btn vierp-btn-outline"
                onClick={() => setPreviewModule(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="vierp-btn vierp-btn-primary"
                onClick={() => {
                  setPreviewModule(null);
                  navigateStudent('find-teacher');
                }}
              >
                Open Find Your Teacher
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Doubt Session Booking Modal */}
      {bookingTeacher && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setBookingTeacher(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-wave-header">
              <h3>
                {bookingTeacher.isFree
                  ? 'Book Doubt Session'
                  : 'Request Callback Slot'}
              </h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setBookingTeacher(null)}
                aria-label="Close"
              >
                <XIcon size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmitBooking}>
              <div className="modal-body">
                <div
                  style={{
                    padding: '9px 12px',
                    background: '#ebf0fb',
                    borderRadius: 6,
                    fontSize: 13,
                  }}
                >
                  <strong>{bookingTeacher.name}</strong> &bull;{' '}
                  {bookingTeacher.subject} (Room {bookingTeacher.room})
                </div>
                <div className="modal-field">
                  <label htmlFor="studentName">Student Name / Reg No.</label>
                  <input
                    id="studentName"
                    name="studentName"
                    type="text"
                    defaultValue={`${session.name} (${session.regNo})`}
                    required
                  />
                </div>
                <div className="modal-field">
                  <label htmlFor="preferredTime">Preferred Time</label>
                  <input
                    id="preferredTime"
                    name="preferredTime"
                    type="text"
                    defaultValue={
                      bookingTeacher.freePeriod || 'After current lecture'
                    }
                    required
                  />
                </div>
                <div className="modal-field">
                  <label htmlFor="topic">Doubt / Topic</label>
                  <textarea
                    id="topic"
                    name="topic"
                    placeholder="Enter topic or question..."
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="vierp-btn vierp-btn-outline"
                  onClick={() => setBookingTeacher(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="vierp-btn vierp-btn-primary">
                  Save Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Support Dialog */}
      {supportOpen && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setSupportOpen(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-wave-header">
              <h3>VIERP Support &amp; Status</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSupportOpen(false)}
                aria-label="Close"
              >
                <XIcon size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="live-stat-row">
                <span>Faculty Status API</span>
                <span
                  className={`vierp-badge ${
                    teachersError ? 'vierp-badge-danger' : 'vierp-badge-success'
                  }`}
                >
                  {teachersError ? 'Offline' : 'Connected'}
                </span>
              </div>
              <div className="live-stat-row">
                <span>Available Faculty</span>
                <strong>
                  {freeCount} / {teachers.length}
                </strong>
              </div>
              <div className="live-stat-row">
                <span>Published Schedule Updates</span>
                <strong>{schedule.length}</strong>
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--vierp-text-muted)' }}>
                Lecture scheduling is managed exclusively via{' '}
                <strong>Faculty Login</strong>. Sign out from the top-right
                avatar menu to switch accounts.
              </p>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="vierp-btn vierp-btn-primary"
                onClick={() => setSupportOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`vierp-toast ${toast.type}`} role="status">
          {toast.type === 'success' ? (
            <CheckCircleIcon size={16} />
          ) : (
            <AlertCircleIcon size={16} />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}

export default App;
