import { useCallback, useEffect, useState } from 'react';
import '../App.css';
import { api, FACULTY_PORTAL_URL } from '../api';
import Login from '../components/Login/Login';
import Dashboard from '../components/Dashboard/Dashboard';
import FindTeacher from '../components/FindTeacher/FindTeacher';
import TeacherDashboard from '../components/TeacherPortal/TeacherDashboard';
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
} from '../components/ModuleIcons';
import {
  SearchIcon,
  XIcon,
  CheckCircleIcon,
  AlertCircleIcon,
} from '../components/Icons';

const STUDENT_SESSION_KEY = 'vierp_student_session_v1';

function loadStudentSession() {
  try {
    const raw = window.sessionStorage.getItem(STUDENT_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getInitials(name = 'Student') {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function StudentApp() {
  const [session, setSession] = useState(loadStudentSession);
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

  const [doubts, setDoubts] = useState([]);
  const [bookingTeacher, setBookingTeacher] = useState(null);
  const [toast, setToast] = useState(null);
  const [liveConnected, setLiveConnected] = useState(true);

  const notify = useCallback((type, text) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.text === text ? null : prev));
    }, 3200);
  }, []);

  const refreshAll = useCallback(async (showSpinner = false) => {
    if (showSpinner) {
      setTeachersLoading(true);
      setScheduleLoading(true);
    }
    try {
      const [tData, sData, dData] = await Promise.all([
        api.getTeachers(),
        api.getSchedule(),
        api.getDoubts(),
      ]);
      setTeachers(Array.isArray(tData) ? tData : []);
      setSchedule(Array.isArray(sData) ? sData : []);
      setDoubts(Array.isArray(dData) ? dData : []);
      setTeachersError('');
      setScheduleError('');
      setLiveConnected(true);
    } catch (err) {
      console.error('Error syncing student portal data:', err);
      setTeachersError(
        'Cannot reach shared API server on port 3001. Please start the backend.'
      );
      setScheduleError(
        'Cannot reach shared API server on port 3001. Please start the backend.'
      );
      setLiveConnected(false);
    } finally {
      setTeachersLoading(false);
      setScheduleLoading(false);
    }
  }, []);

  // Initial fetch + real-time SSE listener linking Faculty website -> Student website
  useEffect(() => {
    let active = true;

    Promise.all([api.getTeachers(), api.getSchedule(), api.getDoubts()])
      .then(([tData, sData, dData]) => {
        if (!active) return;
        setTeachers(Array.isArray(tData) ? tData : []);
        setSchedule(Array.isArray(sData) ? sData : []);
        setDoubts(Array.isArray(dData) ? dData : []);
        setLiveConnected(true);
      })
      .catch((err) => {
        console.error('Error loading student portal:', err);
        if (!active) return;
        setTeachersError(
          'Cannot reach shared API server on port 3001. Please start the backend.'
        );
        setScheduleError(
          'Cannot reach shared API server on port 3001. Please start the backend.'
        );
        setLiveConnected(false);
      })
      .finally(() => {
        if (!active) return;
        setTeachersLoading(false);
        setScheduleLoading(false);
      });

    const unsubscribe = api.subscribeLiveEvents((evt) => {
      if (!active || !evt || evt.type === 'connected') return;
      refreshAll(false);
      if (evt.type === 'schedule_created') {
        notify(
          'success',
          `New lecture published: ${evt.slot?.subject || 'Schedule'} (${evt.slot?.day || ''})`
        );
      } else if (evt.type === 'teacher_status_updated') {
        notify('success', 'Faculty availability updated live.');
      } else if (evt.type === 'doubt_updated' && evt.doubt) {
        notify(
          'success',
          `${evt.doubt.teacherName} marked your doubt request as ${evt.doubt.status}.`
        );
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [refreshAll, notify]);

  useEffect(() => {
    try {
      if (session) {
        window.sessionStorage.setItem(
          STUDENT_SESSION_KEY,
          JSON.stringify(session)
        );
      } else {
        window.sessionStorage.removeItem(STUDENT_SESSION_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [session]);

  const handleLogin = (newSession) => {
    setSession(newSession);
    setStudentView('dashboard');
    setSearchQuery('');
    refreshAll(false);
    notify('success', `Welcome, ${newSession.name}!`);
  };

  const handleLogout = () => {
    setSession(null);
    setStudentView('dashboard');
    setSearchQuery('');
    setProfileOpen(false);
    setNotifOpen(false);
  };

  const navigateStudent = (nextView) => {
    setStudentView(nextView);
    setProfileOpen(false);
    setNotifOpen(false);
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

  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    if (!bookingTeacher || !session) return;
    const fd = new FormData(e.currentTarget);
    try {
      const data = await api.createDoubt({
        teacherId: bookingTeacher.teacherCode || bookingTeacher.id,
        studentName: fd.get('studentName').toString().trim(),
        regNo: session.regNo,
        preferredTime: fd.get('preferredTime').toString().trim(),
        topic: fd.get('topic').toString().trim(),
      });
      if (data.success) {
        setDoubts((prev) => [
          data.doubt,
          ...prev.filter((d) => d.id !== data.doubt.id),
        ]);
        setBookingTeacher(null);
        notify(
          'success',
          `Sent doubt request to ${data.doubt.teacherName} (live on Faculty Website).`
        );
      }
    } catch (err) {
      notify('error', err.message || 'Could not send doubt request.');
    }
  };

  if (!session) {
    return (
      <>
        <Login
          portalMode="student"
          teachers={teachers}
          onLogin={handleLogin}
        />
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

  const studentDoubts = doubts.filter(
    (d) =>
      !d.regNo ||
      d.regNo.toUpperCase() === (session.regNo || '').toUpperCase()
  );
  const freeCount = teachers.filter((t) => t.isFree).length;
  const notifTotal = freeCount + schedule.length;

  const searchPlaceholder =
    studentView === 'find-teacher'
      ? 'Search Faculty, Subject, Room, or Scheduled Day'
      : 'Search Module';

  return (
    <div className="vierp-app">
      {/* Row 1: Top Institute Navbar (Student Website) */}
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
          <span
            className="net-speed-badge"
            title={
              liveConnected
                ? 'Live sync connected to shared backend'
                : 'Backend disconnected'
            }
            style={{ color: liveConnected ? '#16a34a' : '#dc2626' }}
          >
            4G <span className="bolt">&#9889;</span>{' '}
            {liveConnected ? '1.9 Mbps' : 'Offline'}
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
              title="Live Faculty Updates"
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
                      <strong>{freeCount} faculty currently available</strong>
                      <span>
                        Open Find Your Teacher to check rooms and book doubts.
                      </span>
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
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Row 2: Student Info Ribbon */}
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
              onRefresh={() => refreshAll(true)}
              onBookDoubt={setBookingTeacher}
              doubtBookings={studentDoubts}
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
                This module matches the VIERP student dashboard layout. The live
                backend-connected modules are <strong>Find Your Teacher</strong>{' '}
                and <strong>My Time Table</strong>, synced in real time with the
                separate Faculty Website.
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

      {/* Doubt Session Booking Modal (syncs to Faculty Website live!) */}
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
                  <label htmlFor="studentName">Student Name</label>
                  <input
                    id="studentName"
                    name="studentName"
                    type="text"
                    defaultValue={session.name}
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
                  Send to Faculty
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
              <h3>VIERP Student Portal &amp; Live Link</h3>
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
                <span>Shared API Connection</span>
                <span
                  className={`vierp-badge ${
                    liveConnected ? 'vierp-badge-success' : 'vierp-badge-danger'
                  }`}
                >
                  {liveConnected ? 'Live Sync Active' : 'Offline'}
                </span>
              </div>
              <div className="live-stat-row">
                <span>Available Faculty</span>
                <strong>
                  {freeCount} / {teachers.length}
                </strong>
              </div>
              <div className="live-stat-row">
                <span>Published Lectures</span>
                <strong>{schedule.length}</strong>
              </div>
              <div className="live-stat-row">
                <span>My Doubt Requests</span>
                <strong>{studentDoubts.length}</strong>
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--vierp-text-muted)' }}>
                Lecture scheduling lives on the separate Faculty Website:{' '}
                <a
                  href={FACULTY_PORTAL_URL}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: 'var(--vierp-blue)', fontWeight: 600 }}
                >
                  {FACULTY_PORTAL_URL}
                </a>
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

export default StudentApp;
