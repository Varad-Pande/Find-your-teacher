import { useMemo, useState } from 'react';
import { api } from '../../api';
import {
  CalendarIcon,
  PlusIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  BookmarkCheckIcon,
} from '../Icons';
import './TeacherDashboard.css';

const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const TeacherDashboard = ({
  teachers,
  schedule,
  doubts = [],
  loading,
  error,
  onScheduleCreated,
  onScheduleDeleted,
  onTeacherUpdated,
  onDoubtUpdated,
  onNotify,
  onBack,
  timetableOnly = false,
  facultyUser = null,
}) => {
  const activeFaculty = useMemo(() => {
    if (!facultyUser) return null;
    return (
      teachers.find(
        (t) =>
          t.teacherCode === facultyUser.teacherCode ||
          t.id === facultyUser.facultyId
      ) || facultyUser
    );
  }, [teachers, facultyUser]);

  const [submitting, setSubmitting] = useState(false);
  const [formBanner, setFormBanner] = useState(null);
  const [dayFilter, setDayFilter] = useState('all');
  const [scope, setScope] = useState(facultyUser ? 'mine' : 'all');

  // Faculty live status state
  const [isFree, setIsFree] = useState(
    activeFaculty?.isFree !== undefined ? activeFaculty.isFree : true
  );
  const [statusRoom, setStatusRoom] = useState(activeFaculty?.room || 'F-101');
  const [currentClass, setCurrentClass] = useState(
    activeFaculty?.currentClass || ''
  );
  const [currentSubject, setCurrentSubject] = useState(
    activeFaculty?.currentSubject || activeFaculty?.subject || ''
  );
  const [timeRemaining, setTimeRemaining] = useState(
    activeFaculty?.timeRemaining || '30 min'
  );
  const [freePeriod, setFreePeriod] = useState(
    activeFaculty?.freePeriod || 'Period 3 (11:00-12:00)'
  );
  const [statusSaving, setStatusSaving] = useState(false);

  const filteredSchedule = useMemo(() => {
    return schedule.filter((s) => {
      const matchesDay = dayFilter === 'all' || s.day === dayFilter;
      const matchesScope =
        timetableOnly ||
        scope === 'all' ||
        !activeFaculty ||
        s.teacherId.toUpperCase() ===
          (activeFaculty.teacherCode || '').toUpperCase();
      return matchesDay && matchesScope;
    });
  }, [schedule, dayFilter, scope, timetableOnly, activeFaculty]);

  const relevantDoubts = useMemo(() => {
    if (timetableOnly) return [];
    if (scope === 'all' || !activeFaculty) return doubts;
    return doubts.filter(
      (d) =>
        (d.teacherCode || '').toUpperCase() ===
        (activeFaculty.teacherCode || '').toUpperCase()
    );
  }, [doubts, scope, activeFaculty, timetableOnly]);

  const totalHours = useMemo(
    () =>
      filteredSchedule.reduce((sum, s) => sum + (Number(s.duration) || 0), 0),
    [filteredSchedule]
  );

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!activeFaculty) return;
    setStatusSaving(true);
    try {
      const targetId = activeFaculty.teacherCode || activeFaculty.id;
      const data = await api.updateTeacherStatus(targetId, {
        isFree,
        room: statusRoom,
        currentClass: isFree ? '' : currentClass,
        currentSubject: isFree ? '' : currentSubject,
        timeRemaining: isFree ? '' : timeRemaining,
        freePeriod: isFree ? freePeriod : activeFaculty.freePeriod || '',
      });
      if (data.success) {
        onTeacherUpdated?.(data.teacher);
        onNotify(
          'success',
          'Live status updated! Synced instantly to the Student website.'
        );
      }
    } catch (err) {
      onNotify('error', err.message || 'Failed to update status.');
    } finally {
      setStatusSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const payload = {
      teacherId: fd.get('teacherId').toString().trim(),
      classId: fd.get('classId').toString().trim(),
      subject: fd.get('subject').toString().trim(),
      room: fd.get('room').toString().trim(),
      day: fd.get('day').toString().trim(),
      startTime: fd.get('startTime').toString().trim(),
      duration: fd.get('duration').toString().trim(),
    };

    setSubmitting(true);
    setFormBanner(null);

    try {
      const data = await api.createSchedule(payload);
      if (data.success) {
        onScheduleCreated(data.slot);
        form.reset();
        setFormBanner({
          type: 'success',
          text: `Published ${data.slot.subject} for Class ${data.slot.classId} on ${data.slot.day}. Now visible live on the Student website.`,
        });
        onNotify('success', 'Lecture published to Student website!');
      }
    } catch (err) {
      const msg = err.message || 'Failed to update schedule.';
      setFormBanner({ type: 'error', text: msg });
      onNotify('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (slot) => {
    try {
      const data = await api.deleteSchedule(slot.id);
      if (data.success) {
        onScheduleDeleted?.(slot.id);
        onNotify('success', 'Lecture removed from both portals.');
      }
    } catch (err) {
      onNotify('error', err.message || 'Could not remove lecture.');
    }
  };

  const handleDoubtAction = async (doubt, nextStatus) => {
    const noteMap = {
      accepted: `Confirmed at ${doubt.preferredTime} (Room ${activeFaculty?.room || doubt.room})`,
      completed: 'Session completed',
      declined: 'Unavailable at this time, please pick another slot',
    };
    try {
      const data = await api.updateDoubt(doubt.id, {
        status: nextStatus,
        facultyNote: noteMap[nextStatus] || '',
      });
      if (data.success) {
        onDoubtUpdated?.(data.doubt);
        onNotify(
          'success',
          `Marked ${doubt.studentName}'s request as ${nextStatus}.`
        );
      }
    } catch (err) {
      onNotify('error', err.message || 'Could not update doubt request.');
    }
  };

  if (loading) {
    return (
      <div className="vierp-loading">
        <div className="vierp-spinner" />
        <p>Loading schedule...</p>
      </div>
    );
  }

  return (
    <div className="tp-wrapper">
      <div className="subview-topbar">
        <div className="subview-title-group">
          {timetableOnly && onBack && (
            <button
              type="button"
              className="vierp-btn vierp-btn-outline"
              onClick={onBack}
            >
              &larr; Dashboard
            </button>
          )}
          <div>
            <h2>
              {timetableOnly
                ? 'My Time Table'
                : 'Faculty Lecture Schedule System'}
            </h2>
            <p>
              {timetableOnly
                ? 'Read-only view of updated lectures published from the Faculty website'
                : 'Updates saved here push live to the Student website via the shared API'}
            </p>
          </div>
        </div>
        <span className="vierp-badge vierp-badge-info tabular-nums">
          {schedule.length} {schedule.length === 1 ? 'Lecture' : 'Lectures'}{' '}
          Published
        </span>
      </div>

      {error && (
        <div className="vierp-alert vierp-alert-error" role="alert">
          <AlertCircleIcon size={17} />
          <span>{error}</span>
        </div>
      )}

      <div className={`tp-grid ${timetableOnly ? 'table-only' : ''}`}>
        {!timetableOnly && (
          <div className="tp-left-stack">
            {activeFaculty && (
              <section className="tp-card">
                <div className="tp-card-header">
                  <div>
                    <h3>My Live Availability</h3>
                    <p>
                      {activeFaculty.name} ({activeFaculty.teacherCode})
                    </p>
                  </div>
                  <span
                    className={`vierp-badge ${
                      isFree ? 'vierp-badge-success' : 'vierp-badge-danger'
                    }`}
                  >
                    <span className="dot" />
                    {isFree ? 'Free' : 'Busy'}
                  </span>
                </div>
                <form className="tp-form" onSubmit={handleSaveStatus}>
                  <div className="tp-status-toggle" role="group">
                    <button
                      type="button"
                      className={`free ${isFree ? 'active' : ''}`}
                      onClick={() => setIsFree(true)}
                    >
                      Free / Available
                    </button>
                    <button
                      type="button"
                      className={`busy ${!isFree ? 'active' : ''}`}
                      onClick={() => setIsFree(false)}
                    >
                      Busy in Class
                    </button>
                  </div>

                  <div className="tp-field">
                    <label htmlFor="statusRoom">Room / Cabin</label>
                    <input
                      id="statusRoom"
                      type="text"
                      value={statusRoom}
                      onChange={(e) => setStatusRoom(e.target.value)}
                      required
                    />
                  </div>

                  {isFree ? (
                    <div className="tp-field">
                      <label htmlFor="freePeriod">Free Period Slot</label>
                      <input
                        id="freePeriod"
                        type="text"
                        value={freePeriod}
                        onChange={(e) => setFreePeriod(e.target.value)}
                        placeholder="e.g., Period 3 (11:00-12:00)"
                      />
                    </div>
                  ) : (
                    <>
                      <div className="tp-row">
                        <div className="tp-field">
                          <label htmlFor="currentClass">Class</label>
                          <input
                            id="currentClass"
                            type="text"
                            value={currentClass}
                            onChange={(e) => setCurrentClass(e.target.value)}
                            placeholder="e.g., 10A"
                            required
                          />
                        </div>
                        <div className="tp-field">
                          <label htmlFor="timeRemaining">Remaining</label>
                          <input
                            id="timeRemaining"
                            type="text"
                            value={timeRemaining}
                            onChange={(e) => setTimeRemaining(e.target.value)}
                            placeholder="e.g., 25 min"
                            required
                          />
                        </div>
                      </div>
                      <div className="tp-field">
                        <label htmlFor="currentSubject">Current Subject</label>
                        <input
                          id="currentSubject"
                          type="text"
                          value={currentSubject}
                          onChange={(e) => setCurrentSubject(e.target.value)}
                          placeholder="e.g., Algebra"
                          required
                        />
                      </div>
                    </>
                  )}

                  <button
                    type="submit"
                    className="vierp-btn vierp-btn-outline"
                    disabled={statusSaving}
                    style={{ width: '100%' }}
                  >
                    {statusSaving ? 'Updating...' : 'Update Live Status'}
                  </button>
                </form>
              </section>
            )}

            <section className="tp-card">
              <div className="tp-card-header">
                <div>
                  <h3>Publish Lecture Schedule</h3>
                  <p>Shown live on Student website</p>
                </div>
              </div>
              <form className="tp-form" onSubmit={handleSubmit}>
                {formBanner && (
                  <div
                    className={`vierp-alert ${
                      formBanner.type === 'success'
                        ? 'vierp-alert-success'
                        : 'vierp-alert-error'
                    }`}
                    style={{ marginBottom: 0 }}
                    role="status"
                  >
                    {formBanner.type === 'success' ? (
                      <CheckCircleIcon size={16} />
                    ) : (
                      <AlertCircleIcon size={16} />
                    )}
                    <span>{formBanner.text}</span>
                  </div>
                )}

                <div className="tp-row">
                  <div className="tp-field">
                    <label htmlFor="teacherId">Teacher ID</label>
                    <input
                      id="teacherId"
                      type="text"
                      name="teacherId"
                      defaultValue={activeFaculty?.teacherCode || 'T001'}
                      readOnly={Boolean(activeFaculty)}
                      required
                    />
                  </div>

                  <div className="tp-field">
                    <label htmlFor="classId">Class / Division</label>
                    <input
                      id="classId"
                      type="text"
                      name="classId"
                      placeholder="e.g., CS-A / 101"
                      required
                    />
                  </div>
                </div>

                <div className="tp-row">
                  <div className="tp-field">
                    <label htmlFor="subject">Subject</label>
                    <input
                      id="subject"
                      type="text"
                      name="subject"
                      defaultValue={activeFaculty?.subject || ''}
                      placeholder="e.g., Mathematics"
                      required
                    />
                  </div>
                  <div className="tp-field">
                    <label htmlFor="room">Room</label>
                    <input
                      id="room"
                      type="text"
                      name="room"
                      defaultValue={activeFaculty?.room || ''}
                      placeholder="e.g., F-101"
                    />
                  </div>
                </div>

                <div className="tp-row">
                  <div className="tp-field">
                    <label htmlFor="day">Day</label>
                    <select id="day" name="day" defaultValue="" required>
                      <option value="" disabled>
                        Select day
                      </option>
                      {DAYS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="tp-field">
                    <label htmlFor="startTime">Start Time</label>
                    <input id="startTime" type="time" name="startTime" required />
                  </div>
                </div>

                <div className="tp-field">
                  <label htmlFor="duration">Duration (hours)</label>
                  <input
                    id="duration"
                    type="number"
                    name="duration"
                    min="1"
                    max="8"
                    defaultValue="1"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="vierp-btn vierp-btn-primary"
                  disabled={submitting}
                  style={{ width: '100%', height: 40, marginTop: 2 }}
                >
                  <PlusIcon size={15} />
                  {submitting ? 'Publishing...' : 'Publish Lecture'}
                </button>
              </form>
            </section>
          </div>
        )}

        <div className="tp-right-stack">
          <section className="tp-card">
            <div className="tp-card-header">
              <div>
                <h3>
                  {timetableOnly
                    ? 'Updated Class & Extra Lectures'
                    : 'Published Lecture Schedule'}
                </h3>
                <p>
                  {timetableOnly
                    ? 'Published directly by faculty members'
                    : 'Synced live with Student Find Your Teacher'}
                </p>
              </div>
              <select
                className="ft-select"
                value={dayFilter}
                onChange={(e) => setDayFilter(e.target.value)}
                aria-label="Filter by day"
              >
                <option value="all">All Days</option>
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="tp-summary-bar tabular-nums">
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <span>
                  Entries: <strong>{filteredSchedule.length}</strong>
                </span>
                <span>&bull;</span>
                <span>
                  Total Duration: <strong>{totalHours}</strong> hr
                  {totalHours === 1 ? '' : 's'}
                </span>
              </div>

              {!timetableOnly && activeFaculty && (
                <div className="tp-scope-tabs" role="group">
                  <button
                    type="button"
                    className={scope === 'mine' ? 'active' : ''}
                    onClick={() => setScope('mine')}
                  >
                    My Items
                  </button>
                  <button
                    type="button"
                    className={scope === 'all' ? 'active' : ''}
                    onClick={() => setScope('all')}
                  >
                    All Faculty
                  </button>
                </div>
              )}
            </div>

            {filteredSchedule.length === 0 ? (
              <div className="vierp-empty">
                <CalendarIcon size={28} />
                <h4>No lectures scheduled</h4>
                <p>
                  {timetableOnly
                    ? 'Faculty have not published any updated lectures yet.'
                    : 'Use the form on the left to publish a lecture to students.'}
                </p>
              </div>
            ) : (
              <div className="vierp-table-wrap">
                <table className="vierp-table">
                  <thead>
                    <tr>
                      <th>Day</th>
                      <th>Time</th>
                      <th>Subject</th>
                      <th>Faculty</th>
                      <th>Class</th>
                      <th>Room</th>
                      <th>Duration</th>
                      <th>Status</th>
                      {!timetableOnly && <th>Action</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSchedule.map((slot) => (
                      <tr key={slot.id}>
                        <td>
                          <strong>{slot.day}</strong>
                        </td>
                        <td className="tabular-nums">{slot.startTime}</td>
                        <td>{slot.subject}</td>
                        <td>
                          <strong>{slot.teacherName || slot.teacherId}</strong>
                          <div
                            style={{
                              fontSize: 11,
                              color: 'var(--vierp-text-muted)',
                            }}
                          >
                            {slot.teacherId}
                          </div>
                        </td>
                        <td>Class {slot.classId}</td>
                        <td>{slot.room || 'TBA'}</td>
                        <td className="tabular-nums">{slot.duration} hr</td>
                        <td>
                          <span className="vierp-badge vierp-badge-success">
                            <span className="dot" />
                            {slot.status || 'scheduled'}
                          </span>
                        </td>
                        {!timetableOnly && (
                          <td>
                            <button
                              type="button"
                              className="tp-delete-btn"
                              onClick={() => handleDelete(slot)}
                            >
                              Remove
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {!timetableOnly && (
            <section className="tp-card">
              <div className="tp-card-header">
                <div>
                  <h3 style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    <BookmarkCheckIcon size={16} />
                    Incoming Student Doubt Requests
                  </h3>
                  <p>Booked live from the Student Website</p>
                </div>
                <span className="vierp-badge vierp-badge-warning tabular-nums">
                  {relevantDoubts.filter((d) => d.status === 'pending').length}{' '}
                  Pending
                </span>
              </div>

              {relevantDoubts.length === 0 ? (
                <div className="vierp-empty">
                  <h4>No doubt requests yet</h4>
                  <p>
                    When a student books a doubt session on the Student Website,
                    it appears here instantly.
                  </p>
                </div>
              ) : (
                <div className="vierp-table-wrap">
                  <table className="vierp-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Faculty</th>
                        <th>Preferred Slot</th>
                        <th>Topic</th>
                        <th>Status</th>
                        <th>Respond</th>
                      </tr>
                    </thead>
                    <tbody>
                      {relevantDoubts.map((d) => {
                        const badgeClass =
                          d.status === 'accepted'
                            ? 'vierp-badge-success'
                            : d.status === 'completed'
                              ? 'vierp-badge-info'
                              : d.status === 'declined'
                                ? 'vierp-badge-danger'
                                : 'vierp-badge-warning';
                        return (
                          <tr key={d.id}>
                            <td>
                              <strong>{d.studentName}</strong>
                              {d.regNo && (
                                <div
                                  style={{
                                    fontSize: 11,
                                    color: 'var(--vierp-text-muted)',
                                  }}
                                >
                                  {d.regNo}
                                </div>
                              )}
                            </td>
                            <td>{d.teacherName}</td>
                            <td>{d.preferredTime}</td>
                            <td>{d.topic}</td>
                            <td>
                              <span
                                className={`vierp-badge ${badgeClass}`}
                                style={{ textTransform: 'capitalize' }}
                              >
                                {d.status}
                              </span>
                            </td>
                            <td>
                              <div className="tp-action-row">
                                {d.status !== 'accepted' &&
                                  d.status !== 'completed' && (
                                    <button
                                      type="button"
                                      className="tp-action-btn accept"
                                      onClick={() =>
                                        handleDoubtAction(d, 'accepted')
                                      }
                                    >
                                      Accept
                                    </button>
                                  )}
                                {d.status === 'accepted' && (
                                  <button
                                    type="button"
                                    className="tp-action-btn complete"
                                    onClick={() =>
                                      handleDoubtAction(d, 'completed')
                                    }
                                  >
                                    Complete
                                  </button>
                                )}
                                {d.status === 'pending' && (
                                  <button
                                    type="button"
                                    className="tp-action-btn decline"
                                    onClick={() =>
                                      handleDoubtAction(d, 'declined')
                                    }
                                  >
                                    Decline
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboard;
