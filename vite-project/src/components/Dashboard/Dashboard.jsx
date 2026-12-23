import { useMemo } from 'react';
import { ModuleIllustration } from '../ModuleIcons';
import './Dashboard.css';

/* Student Dashboard modules (strictly student-facing; no Faculty Schedule Portal) */
const STUDENT_MODULES = [
  { id: 'find-teacher', title: 'Find Your Teacher', icon: 'find-teacher', live: true },
  { id: 'timetable', title: 'My Time Table', icon: 'timetable', live: true },
  { id: 'academics', title: 'Academics', icon: 'academics' },
  { id: 'accounts', title: 'Accounts', icon: 'accounts' },
  { id: 'admission', title: 'Admission', icon: 'admission' },
  { id: 'assignment', title: 'Assignment', icon: 'assignment' },
  { id: 'career', title: 'Career Choice', icon: 'career' },
  { id: 'certificate', title: 'Certificate', icon: 'certificate' },
  { id: 'event', title: 'Event', icon: 'event' },
  { id: 'examination', title: 'Examination', icon: 'examination' },
  { id: 'feedback', title: 'Feedback', icon: 'feedback' },
  { id: 'grievance', title: 'Grievance', icon: 'grievance' },
  { id: 'hostel', title: 'Hostel', icon: 'hostel' },
  { id: 'lab-exam', title: 'Lab Examination', icon: 'lab-exam' },
  { id: 'learner-language', title: 'Learner Language', icon: 'learner-language' },
  { id: 'guardian', title: 'My Guardian', icon: 'guardian' },
  { id: 'project', title: 'Project Monitoring', icon: 'project' },
  { id: 'quiz', title: 'Quiz', icon: 'quiz' },
];

const Dashboard = ({
  searchQuery,
  teachers,
  schedule,
  onSelectModule,
  onClearSearch,
}) => {
  const freeCount = teachers.filter((t) => t.isFree).length;

  const visibleModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return STUDENT_MODULES;
    return STUDENT_MODULES.filter((m) => m.title.toLowerCase().includes(q));
  }, [searchQuery]);

  const getBadgeText = (id) => {
    if (id === 'find-teacher') return `${freeCount} Free`;
    if (id === 'timetable' && schedule.length > 0)
      return `${schedule.length} Updated`;
    return null;
  };

  return (
    <div className="vierp-module-grid" role="list" aria-label="Student modules">
      {visibleModules.length === 0 ? (
        <div className="tile-grid-empty">
          <h4 style={{ marginBottom: 6 }}>
            No module matches &ldquo;{searchQuery}&rdquo;
          </h4>
          <p style={{ fontSize: 13, marginBottom: 14 }}>
            Try searching for &ldquo;Find Your Teacher&rdquo; or &ldquo;My Time Table&rdquo;.
          </p>
          <button
            type="button"
            className="vierp-btn vierp-btn-outline"
            onClick={onClearSearch}
          >
            Clear Search
          </button>
        </div>
      ) : (
        visibleModules.map((mod) => {
          const badge = getBadgeText(mod.id);
          return (
            <button
              key={mod.id}
              type="button"
              role="listitem"
              className={`vierp-tile ${mod.live ? 'live-module' : ''}`}
              onClick={() => onSelectModule(mod)}
              title={
                mod.live
                  ? `Open ${mod.title}`
                  : `${mod.title} (UI module preview)`
              }
            >
              <div className="tile-gradient-top">
                {badge && (
                  <span
                    className={`tile-live-pill ${
                      mod.id === 'find-teacher' ? '' : 'blue'
                    }`}
                  >
                    {badge}
                  </span>
                )}
                <span className="tile-title">{mod.title}</span>

                <svg
                  className="tile-wave-svg"
                  viewBox="0 0 200 40"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M0,4 C45,36 155,36 200,4 L200,40 L0,40 Z"
                    fill="#ffffff"
                  />
                </svg>
              </div>

              <div className="tile-white-bottom">
                <div className="tile-icon-circle">
                  <ModuleIllustration id={mod.icon} />
                </div>
              </div>
            </button>
          );
        })
      )}
    </div>
  );
};

export default Dashboard;
