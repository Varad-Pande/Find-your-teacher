import { useCallback, useEffect, useState } from 'react';
import '../App.css';
import { api, STUDENT_PORTAL_URL } from '../api';
import Login from '../components/Login/Login';
import TeacherDashboard from '../components/TeacherPortal/TeacherDashboard';
import { VitLogo, StudentAvatarSvg } from '../components/ModuleIcons';
import { CheckCircleIcon, AlertCircleIcon } from '../components/Icons';

const FACULTY_SESSION_KEY = 'vierp_faculty_session_v1';

function loadFacultySession() {
  try {
    const raw = window.sessionStorage.getItem(FACULTY_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getInitials(name = 'Faculty') {
  return name
    .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s*/i, '')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function FacultyApp() {
  const [session, setSession] = useState(loadFacultySession);
  const [teachers, setTeachers] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [doubts, setDoubts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [liveConnected, setLiveConnected] = useState(true);
  const [toast, setToast] = useState(null);

  const notify = useCallback((type, text) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.text === text ? null : prev));
    }, 3200);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [tData, sData, dData] = await Promise.all([
        api.getTeachers(),
        api.getSchedule(),
        api.getDoubts(),
      ]);
      setTeachers(Array.isArray(tData) ? tData : []);
      setSchedule(Array.isArray(sData) ? sData : []);
      setDoubts(Array.isArray(dData) ? dData : []);
      setError('');
      setLiveConnected(true);
    } catch (err) {
      console.error('Error loading faculty portal data:', err);
      setError(
        'Cannot reach shared API server on port 3001. Please start the backend.'
      );
      setLiveConnected(false);
    } finally {
      setLoading(false);
    }
  }, []);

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
        console.error('Error loading faculty portal:', err);
        if (!active) return;
        setError(
          'Cannot reach shared API server on port 3001. Please start the backend.'
        );
        setLiveConnected(false);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    const unsubscribe = api.subscribeLiveEvents((evt) => {
      if (!active || !evt || evt.type === 'connected') return;
      refreshAll();
      if (evt.type === 'doubt_created' && evt.doubt) {
        notify(
          'success',
          `New doubt request from ${evt.doubt.studentName} for ${evt.doubt.teacherName}.`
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
          FACULTY_SESSION_KEY,
          JSON.stringify(session)
        );
      } else {
        window.sessionStorage.removeItem(FACULTY_SESSION_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [session]);

  const handleScheduleCreated = (newSlot) => {
    setSchedule((prev) =>
      prev.some((s) => s.id === newSlot.id) ? prev : [...prev, newSlot]
    );
    setTeachers((prev) =>
      prev.map((t) => {
        const matches =
          (t.teacherCode || '').toUpperCase() ===
          (newSlot.teacherId || '').toUpperCase();
        if (!matches) return t;
        const existing = t.scheduledLectures || [];
        return {
          ...t,
          scheduledLectures: existing.some((s) => s.id === newSlot.id)
            ? existing
            : [...existing, newSlot],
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

  const handleDoubtUpdated = (updatedDoubt) => {
    setDoubts((prev) =>
      prev.map((d) => (d.id === updatedDoubt.id ? updatedDoubt : d))
    );
  };

  if (!session) {
    return (
      <>
        <Login
          portalMode="faculty"
          teachers={teachers}
          onLogin={(s) => {
            setSession(s);
            refreshAll();
            notify('success', `Signed in as ${s.name}.`);
          }}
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
          <span
            className={`vierp-badge ${
              liveConnected ? 'vierp-badge-success' : 'vierp-badge-danger'
            }`}
          >
            <span className="dot" />
            {liveConnected ? 'Synced to Student Site' : 'API Offline'}
          </span>

          <a
            href={STUDENT_PORTAL_URL}
            target="_blank"
            rel="noreferrer"
            className="vierp-btn vierp-btn-outline"
            style={{ textDecoration: 'none' }}
          >
            Open Student Website &#8599;
          </a>

          <button
            type="button"
            className="vierp-btn vierp-btn-outline"
            onClick={() => setSession(null)}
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
        <span className="student-meta">Faculty ID: {session.teacherCode}</span>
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
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <TeacherDashboard
            teachers={teachers}
            schedule={schedule}
            doubts={doubts}
            loading={loading}
            error={error}
            facultyUser={session}
            onScheduleCreated={handleScheduleCreated}
            onScheduleDeleted={handleScheduleDeleted}
            onTeacherUpdated={handleTeacherUpdated}
            onDoubtUpdated={handleDoubtUpdated}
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

export default FacultyApp;
