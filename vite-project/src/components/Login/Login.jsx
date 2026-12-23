import { useState } from 'react';
import { VitLogo } from '../ModuleIcons';
import { FACULTY_PORTAL_URL, STUDENT_PORTAL_URL } from '../../api';
import './Login.css';

const Login = ({ teachers, onLogin, portalMode = 'both' }) => {
  const lockedStudent = portalMode === 'student';
  const lockedFaculty = portalMode === 'faculty';
  const [mode, setMode] = useState(lockedFaculty ? 'faculty' : 'student');

  const [studentName, setStudentName] = useState('VARAD PANDE');
  const [regNo, setRegNo] = useState('1251040037');
  const [branch, setBranch] = useState(
    'BTech - Computer Science and Engineering (Data Science)'
  );
  const [selectedFacultyCode, setSelectedFacultyCode] = useState('T001');

  const activeMode = lockedStudent
    ? 'student'
    : lockedFaculty
      ? 'faculty'
      : mode;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (activeMode === 'student') {
      onLogin({
        role: 'student',
        name: studentName.trim() || 'VARAD PANDE',
        regNo: regNo.trim() || '1251040037',
        branch:
          branch.trim() ||
          'BTech - Computer Science and Engineering (Data Science)',
      });
    } else {
      const matched =
        teachers.find((t) => t.teacherCode === selectedFacultyCode) ||
        teachers[0] || {
          id: 1,
          teacherCode: 'T001',
          name: 'Dr. Smith',
          subject: 'Mathematics',
          room: 'F-101',
        };
      onLogin({
        role: 'faculty',
        facultyId: matched.id,
        teacherCode: matched.teacherCode || `T00${matched.id}`,
        name: matched.name,
        subject: matched.subject,
        room: matched.room,
      });
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-hero">
          <p
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: '#1e3a8a',
            }}
          >
            {lockedStudent
              ? 'VIERP STUDENT PORTAL'
              : lockedFaculty
                ? 'VIERP FACULTY PORTAL'
                : 'VIERP • EDUPLUS CAMPUS'}
          </p>
          <h1>Vishwakarma Institute of Technology, Pune</h1>
          <p>
            {lockedStudent
              ? 'Sign in to view your dashboard, faculty status & updated schedules'
              : lockedFaculty
                ? 'Sign in to update room availability, schedules & doubt requests'
                : 'Sign in to access your Student or Faculty portal'}
          </p>
          <svg
            className="login-hero-wave"
            viewBox="0 0 400 32"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0,4 C110,32 290,32 400,4 L400,32 L0,32 Z"
              fill="#ffffff"
            />
          </svg>
        </div>

        <div className="login-logo-ring">
          <VitLogo />
        </div>

        <div className="login-body">
          {!lockedStudent && !lockedFaculty && (
            <div
              className="login-role-tabs"
              role="tablist"
              aria-label="Login type"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === 'student'}
                className={`login-role-tab ${
                  activeMode === 'student' ? 'active' : ''
                }`}
                onClick={() => setMode('student')}
              >
                Student Login
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === 'faculty'}
                className={`login-role-tab ${
                  activeMode === 'faculty' ? 'active' : ''
                }`}
                onClick={() => setMode('faculty')}
              >
                Faculty Login
              </button>
            </div>
          )}

          <form className="login-form" onSubmit={handleSubmit}>
            {activeMode === 'student' ? (
              <>
                <div className="login-field">
                  <label htmlFor="login-reg">Registration No.</label>
                  <input
                    id="login-reg"
                    type="text"
                    value={regNo}
                    onChange={(e) => setRegNo(e.target.value)}
                    placeholder="e.g., 1251040037"
                    required
                  />
                </div>
                <div className="login-field">
                  <label htmlFor="login-name">Student Name</label>
                  <input
                    id="login-name"
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Enter student name"
                    required
                  />
                </div>
                <div className="login-field">
                  <label htmlFor="login-branch">Program / Branch</label>
                  <input
                    id="login-branch"
                    type="text"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    required
                  />
                </div>
              </>
            ) : (
              <>
                <div className="login-field">
                  <label htmlFor="login-faculty">Select Faculty Account</label>
                  <select
                    id="login-faculty"
                    value={selectedFacultyCode}
                    onChange={(e) => setSelectedFacultyCode(e.target.value)}
                    required
                  >
                    {teachers.length > 0 ? (
                      teachers.map((t) => (
                        <option
                          key={t.id}
                          value={t.teacherCode || `T00${t.id}`}
                        >
                          {t.teacherCode || `T00${t.id}`} &mdash; {t.name} (
                          {t.subject})
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="T001">
                          T001 &mdash; Dr. Smith (Mathematics)
                        </option>
                        <option value="T002">
                          T002 &mdash; Prof. Johnson (Physics)
                        </option>
                        <option value="T003">
                          T003 &mdash; Dr. Williams (Chemistry)
                        </option>
                        <option value="T004">
                          T004 &mdash; Prof. Brown (Biology)
                        </option>
                        <option value="T005">
                          T005 &mdash; Dr. Davis (Computer Science)
                        </option>
                      </>
                    )}
                  </select>
                </div>

                <div
                  style={{
                    padding: '10px 12px',
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    borderRadius: 6,
                    fontSize: 12.5,
                    color: '#1e3a8a',
                    lineHeight: 1.45,
                  }}
                >
                  <strong>Connected in Real Time:</strong> Availability updates
                  and published lectures sync instantaneously to the Student
                  website, and student doubt requests appear here live.
                </div>
              </>
            )}

            <button
              type="submit"
              className="vierp-btn vierp-btn-primary login-submit-btn"
            >
              {activeMode === 'student'
                ? 'Sign In to Student Website'
                : 'Sign In to Faculty Website'}
            </button>
          </form>

          <p className="login-note">
            {lockedStudent && (
              <>
                Are you a faculty member?{' '}
                <a
                  href={FACULTY_PORTAL_URL}
                  style={{ color: 'var(--vierp-blue)', fontWeight: 600 }}
                >
                  Open Faculty Website &rarr;
                </a>
              </>
            )}
            {lockedFaculty && (
              <>
                Are you a student?{' '}
                <a
                  href={STUDENT_PORTAL_URL}
                  style={{ color: 'var(--vierp-blue)', fontWeight: 600 }}
                >
                  Open Student Website &rarr;
                </a>
              </>
            )}
            {!lockedStudent && !lockedFaculty && (
              <>
                Connected to the shared backend API powering both the Student
                and Faculty portals.
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
