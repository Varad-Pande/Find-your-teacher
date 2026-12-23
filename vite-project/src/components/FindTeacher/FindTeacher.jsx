import { useMemo, useState } from 'react';
import {
  MapPinIcon,
  ClockIcon,
  BookIcon,
  CalendarIcon,
  GridIcon,
  ListIcon,
  RefreshIcon,
  AlertCircleIcon,
  BookmarkCheckIcon,
  UsersIcon,
} from '../Icons';
import './FindTeacher.css';

const getInitials = (name) =>
  name
    .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s*/i, '')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

const FindTeacher = ({
  teachers,
  loading,
  error,
  searchQuery,
  onClearSearch,
  onRefresh,
  onBookDoubt,
  doubtBookings,
  onBack,
}) => {
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'free' | 'busy' | 'scheduled'
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid');

  const subjects = useMemo(
    () => Array.from(new Set(teachers.map((t) => t.subject))).sort(),
    [teachers]
  );

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teachers.filter((t) => {
      const lectures = t.scheduledLectures || [];
      const matchesQ =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.room.toLowerCase().includes(q) ||
        (t.teacherCode && t.teacherCode.toLowerCase().includes(q)) ||
        lectures.some(
          (l) =>
            l.subject.toLowerCase().includes(q) ||
            l.day.toLowerCase().includes(q) ||
            l.classId.toLowerCase().includes(q)
        );
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'free' && t.isFree) ||
        (statusFilter === 'busy' && !t.isFree) ||
        (statusFilter === 'scheduled' && lectures.length > 0);
      const matchesSubject =
        subjectFilter === 'all' || t.subject === subjectFilter;
      return matchesQ && matchesStatus && matchesSubject;
    });
  }, [teachers, searchQuery, statusFilter, subjectFilter]);

  const freeCount = teachers.filter((t) => t.isFree).length;
  const busyCount = teachers.length - freeCount;
  const scheduledCount = teachers.filter(
    (t) => (t.scheduledLectures || []).length > 0
  ).length;

  if (loading) {
    return (
      <div className="vierp-loading">
        <div className="vierp-spinner" />
        <p>Loading live faculty availability &amp; schedules...</p>
      </div>
    );
  }

  return (
    <div className="ft-wrapper">
      <div className="subview-topbar">
        <div className="subview-title-group">
          <button
            type="button"
            className="vierp-btn vierp-btn-outline"
            onClick={onBack}
          >
            &larr; Dashboard
          </button>
          <div>
            <h2>Find Your Teacher</h2>
            <p>
              Live room status &amp; updated lecture schedules published by
              faculty
            </p>
          </div>
        </div>
        <button
          type="button"
          className="vierp-btn vierp-btn-outline"
          onClick={onRefresh}
        >
          <RefreshIcon size={14} />
          Refresh Live Data
        </button>
      </div>

      {error && (
        <div className="vierp-alert vierp-alert-error" role="alert">
          <AlertCircleIcon size={17} />
          <span>{error}</span>
        </div>
      )}

      <div className="ft-toolbar">
        <div className="ft-toolbar-left">
          <div className="ft-filter-pills" role="group" aria-label="Status filter">
            <button
              type="button"
              className={`ft-pill ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              All ({teachers.length})
            </button>
            <button
              type="button"
              className={`ft-pill ${statusFilter === 'free' ? 'active' : ''}`}
              onClick={() => setStatusFilter('free')}
            >
              Free ({freeCount})
            </button>
            <button
              type="button"
              className={`ft-pill ${statusFilter === 'busy' ? 'active' : ''}`}
              onClick={() => setStatusFilter('busy')}
            >
              Busy ({busyCount})
            </button>
            <button
              type="button"
              className={`ft-pill ${
                statusFilter === 'scheduled' ? 'active' : ''
              }`}
              onClick={() => setStatusFilter('scheduled')}
            >
              Updated Schedule ({scheduledCount})
            </button>
          </div>

          <select
            className="ft-select"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by subject"
          >
            <option value="all">All Subjects</option>
            {subjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>

          {searchQuery.trim() && (
            <button
              type="button"
              className="vierp-btn vierp-btn-outline"
              style={{ height: 32, padding: '0 10px', fontSize: 12 }}
              onClick={onClearSearch}
            >
              Clear &ldquo;{searchQuery.trim()}&rdquo; &times;
            </button>
          )}
        </div>

        <div className="ft-view-toggle" role="group" aria-label="View mode">
          <button
            type="button"
            className={viewMode === 'grid' ? 'active' : ''}
            onClick={() => setViewMode('grid')}
            title="Card View"
            aria-label="Card View"
          >
            <GridIcon size={15} />
          </button>
          <button
            type="button"
            className={viewMode === 'table' ? 'active' : ''}
            onClick={() => setViewMode('table')}
            title="Table View"
            aria-label="Table View"
          >
            <ListIcon size={15} />
          </button>
        </div>
      </div>

      {filteredTeachers.length === 0 ? (
        <div className="ft-table-card vierp-empty">
          <UsersIcon size={28} />
          <h4>No teachers match your filter</h4>
          <p>Use the top search bar or reset filters above.</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="ft-grid">
          {filteredTeachers.map((teacher) => {
            const lectures = teacher.scheduledLectures || [];
            return (
              <article key={teacher.id} className="ft-card">
                <div className="ft-card-top">
                  <span
                    className={`ft-card-status vierp-badge ${
                      teacher.isFree
                        ? 'vierp-badge-success'
                        : 'vierp-badge-danger'
                    }`}
                  >
                    <span className="dot" />
                    {teacher.isFree ? 'Active / Free' : 'In Class'}
                  </span>
                  <h3>{teacher.name}</h3>
                  <div className="ft-card-subject">
                    {teacher.subject}
                    {teacher.teacherCode ? ` · ${teacher.teacherCode}` : ''}
                  </div>
                  <svg
                    className="ft-card-wave"
                    viewBox="0 0 200 30"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M0,4 C50,28 150,28 200,4 L200,30 L0,30 Z"
                      fill="#ffffff"
                    />
                  </svg>
                </div>

                <div className="ft-card-body">
                  <div
                    className={`ft-avatar-circle ${
                      teacher.isFree ? 'free' : 'busy'
                    }`}
                  >
                    {getInitials(teacher.name)}
                  </div>

                  <div className="ft-meta-box">
                    <div className="ft-meta-row">
                      <MapPinIcon size={14} />
                      <span>
                        Faculty Room <strong>{teacher.room}</strong>
                      </span>
                    </div>
                    {teacher.isFree ? (
                      <div className="ft-meta-row">
                        <ClockIcon size={14} />
                        <span>
                          Free:{' '}
                          <strong>
                            {teacher.freePeriod || 'No fixed period'}
                          </strong>
                        </span>
                      </div>
                    ) : (
                      <>
                        <div className="ft-meta-row">
                          <BookIcon size={14} />
                          <span>
                            <strong>{teacher.currentClass}</strong> &ndash;{' '}
                            {teacher.currentSubject}
                          </span>
                        </div>
                        <div className="ft-meta-row">
                          <ClockIcon size={14} />
                          <span>
                            Remaining:{' '}
                            <strong className="tabular-nums">
                              {teacher.timeRemaining}
                            </strong>
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {lectures.length > 0 && (
                    <div className="ft-schedule-box">
                      <div className="ft-schedule-head">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <CalendarIcon size={12} />
                          Updated Schedule
                        </span>
                        <span>{lectures.length}</span>
                      </div>
                      {lectures.slice(0, 3).map((lec) => (
                        <div key={lec.id} className="ft-schedule-entry">
                          <strong>
                            {lec.day} at {lec.startTime} ({lec.duration} hr)
                          </strong>
                          <span>
                            {lec.subject} &bull; Class {lec.classId}
                            {lec.room ? ` · Room ${lec.room}` : ''}
                          </span>
                        </div>
                      ))}
                      {lectures.length > 3 && (
                        <span style={{ fontSize: 11, color: '#1d4ed8', fontWeight: 600 }}>
                          +{lectures.length - 3} more in My Time Table
                        </span>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    className={`vierp-btn ${
                      teacher.isFree ? 'vierp-btn-primary' : 'vierp-btn-outline'
                    }`}
                    style={{ width: '100%', marginTop: 'auto' }}
                    onClick={() => onBookDoubt(teacher)}
                  >
                    {teacher.isFree
                      ? 'Book Doubt Session'
                      : 'Request Callback Slot'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="ft-table-card vierp-table-wrap">
          <table className="vierp-table">
            <thead>
              <tr>
                <th>Faculty</th>
                <th>Subject</th>
                <th>Room</th>
                <th>Status</th>
                <th>Current Activity</th>
                <th>Updated Faculty Schedule</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTeachers.map((teacher) => {
                const lectures = teacher.scheduledLectures || [];
                return (
                  <tr key={teacher.id}>
                    <td>
                      <strong>{teacher.name}</strong>
                      {teacher.teacherCode && (
                        <div style={{ fontSize: 11, color: 'var(--vierp-text-muted)' }}>
                          {teacher.teacherCode}
                        </div>
                      )}
                    </td>
                    <td>{teacher.subject}</td>
                    <td>{teacher.room}</td>
                    <td>
                      <span
                        className={`vierp-badge ${
                          teacher.isFree
                            ? 'vierp-badge-success'
                            : 'vierp-badge-danger'
                        }`}
                      >
                        <span className="dot" />
                        {teacher.isFree ? 'Free' : 'Busy'}
                      </span>
                    </td>
                    <td>
                      {teacher.isFree
                        ? teacher.freePeriod || 'Available on request'
                        : `${teacher.currentClass} · ${teacher.currentSubject} (${teacher.timeRemaining})`}
                    </td>
                    <td>
                      {lectures.length === 0 ? (
                        <span style={{ color: 'var(--vierp-text-muted)', fontSize: 12 }}>
                          No updates
                        </span>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {lectures.map((lec) => (
                            <span key={lec.id} style={{ fontSize: 12 }}>
                              <strong>{lec.day} {lec.startTime}</strong> &ndash;{' '}
                              {lec.subject} (Class {lec.classId})
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`vierp-btn ${
                          teacher.isFree
                            ? 'vierp-btn-primary'
                            : 'vierp-btn-outline'
                        }`}
                        style={{ height: 30, padding: '0 10px', fontSize: 12 }}
                        onClick={() => onBookDoubt(teacher)}
                      >
                        {teacher.isFree ? 'Book Session' : 'Request Slot'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {doubtBookings.length > 0 && (
        <section className="ft-requests-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <h3
              style={{
                fontSize: 14,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <BookmarkCheckIcon size={16} />
              My Doubt Requests ({doubtBookings.length})
            </h3>
            <span className="vierp-badge vierp-badge-info">Saved locally</span>
          </div>
          <div className="ft-requests-list">
            {doubtBookings.map((b) => {
              const status = (b.status || 'pending').toLowerCase();
              const badgeClass =
                status === 'accepted'
                  ? 'vierp-badge-success'
                  : status === 'completed'
                    ? 'vierp-badge-info'
                    : status === 'declined'
                      ? 'vierp-badge-danger'
                      : 'vierp-badge-warning';
              return (
                <div key={b.id} className="ft-request-item">
                  <div>
                    <strong>{b.teacherName}</strong>
                    <span>
                      {b.preferredTime} &bull; {b.topic}
                    </span>
                    {b.facultyNote && (
                      <div style={{ marginTop: 3, fontSize: 11.5, color: '#1e3a8a' }}>
                        Note: {b.facultyNote}
                      </div>
                    )}
                  </div>
                  <span
                    className={`vierp-badge ${badgeClass}`}
                    style={{ textTransform: 'capitalize' }}
                  >
                    {status}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

export default FindTeacher;
