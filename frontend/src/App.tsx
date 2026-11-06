import { useState } from "react";
import Header from "./components/layout/Header";
import Sidebar from "./components/layout/Sidebar";
import Icon from "./components/common/Icon";
import StudentsPage from "./components/students/StudentsPage";
import StudentPortal from "./components/students/StudentPortal";
import AIAnalysisPage from "./components/ai/AIAnalysisPage";
import { navItems } from "./data/navigation";
import {
  currentUser,
  stats,
  topStudents,
  recentActivities,
  latestProjects,
  suggestedSkills,
  suggestedOpportunities,
} from "./data/mockData";
import type { NavId } from "./types";
import "./App.css";

function App() {
  const [activePage, setActivePage] = useState<NavId>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app">
      <Sidebar
        items={navItems}
        activeId={activePage}
        open={sidebarOpen}
        onSelect={setActivePage}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="app__main">
        <Header user={currentUser} onMenuClick={() => setSidebarOpen(true)} />

        <main className="dashboard">
          {activePage === "student-portal" ? (
            <StudentPortal />
          ) : activePage === "students" ? (
            <StudentsPage />
          ) : activePage === "ai-analysis" ? (
            <AIAnalysisPage />
          ) : (
            <>
              <div className="dashboard__heading">
                <div>
                  <p className="dashboard__eyebrow">FACTORY INTELLIGENCE</p>
                  <h1>
                    {activePage === "overview"
                      ? "Dashboard Overview"
                      : navItems.find((item) => item.id === activePage)?.label}
                  </h1>
                  <p className="dashboard__subtitle">
                    Discover talent, track development, and connect
                    opportunities.
                  </p>
                </div>

                <div className="dashboard__date">
                  <Icon name="overview" size={16} />
                  <span>TalentBridge AI</span>
                </div>
              </div>

              <section className="stats-grid">
                {stats.map((stat) => (
                  <article className="stat-card" key={stat.id}>
                    <div className="stat-card__top">
                      <span className="stat-card__label">{stat.label}</span>
                      <span className="stat-card__icon">
                        <Icon name={stat.icon} size={21} />
                      </span>
                    </div>

                    <div className="stat-card__bottom">
                      <strong>{stat.value}</strong>
                      <span className="stat-card__change">
                        <Icon name="arrowUp" size={14} />
                        {stat.change}
                      </span>
                    </div>

                    <span className="stat-card__note">{stat.note}</span>
                  </article>
                ))}
              </section>

              <section className="dashboard-grid">
                <article className="panel students-panel">
                  <div className="panel__heading">
                    <div>
                      <h2>Top Performing Students</h2>
                      <p>Students with strong documented profiles</p>
                    </div>
                    <Icon name="students" size={21} />
                  </div>

                  <div className="student-list">
                    {topStudents.map((student, index) => (
                      <div className="student-row" key={student.id}>
                        <div className="student-rank">{index + 1}</div>

                        <div className="student-info">
                          <strong>{student.name}</strong>
                          <span>{student.department}</span>
                          <div className="student-skills">
                            {student.skills.slice(0, 3).map((skill) => (
                              <span key={skill}>{skill}</span>
                            ))}
                          </div>
                        </div>

                        <div className="student-progress">
                          <strong>{student.progress}%</strong>
                          <div className="progress-track">
                            <div style={{ width: `${student.progress}%` }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>

                <article className="panel activity-panel">
                  <div className="panel__heading">
                    <div>
                      <h2>Recent Activity</h2>
                      <p>Latest student and engineer updates</p>
                    </div>
                    <Icon name="overview" size={21} />
                  </div>

                  <div className="activity-list">
                    {recentActivities.map((activity) => (
                      <div className="activity-row" key={activity.id}>
                        <span
                          className={`activity-icon activity-icon--${activity.type}`}
                        >
                          <Icon
                            name={
                              activity.type === "certificate"
                                ? "award"
                                : activity.type === "project"
                                  ? "projects"
                                  : activity.type === "feedback"
                                    ? "message"
                                    : "skills"
                            }
                            size={17}
                          />
                        </span>

                        <div>
                          <p>
                            <strong>{activity.student}</strong>{" "}
                            {activity.description}
                          </p>
                          <span>{activity.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>

                <article className="panel projects-panel">
                  <div className="panel__heading">
                    <div>
                      <h2>Latest Projects</h2>
                      <p>Student-led projects and initiatives</p>
                    </div>
                    <Icon name="projects" size={21} />
                  </div>

                  <div className="project-list">
                    {latestProjects.map((project) => (
                      <div className="project-row" key={project.id}>
                        <div className="project-info">
                          <strong>{project.title}</strong>
                          <span>
                            Lead: {project.lead} · {project.teamSize} members
                          </span>
                        </div>

                        <div className="project-meta">
                          <span
                            className={`project-status project-status--${project.status.toLowerCase().replaceAll(" ", "-")}`}
                          >
                            {project.status}
                          </span>
                          <span>{project.progress}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>

                <article className="panel insights-panel">
                  <div className="panel__heading">
                    <div>
                      <h2>AI Insights</h2>
                      <p>Suggestions based on documented evidence</p>
                    </div>
                    <Icon name="sparkle" size={21} />
                  </div>

                  <div className="insight-section">
                    <h3>Suggested Skills</h3>
                    {suggestedSkills.map((item) => (
                      <div className="insight-item" key={item.id}>
                        <strong>{item.skill}</strong>
                        <span>
                          {item.student} · {item.confidence} confidence
                        </span>
                        <p>{item.evidence}</p>
                      </div>
                    ))}
                  </div>

                  <div className="insight-section">
                    <h3>Opportunity Matches</h3>
                    {suggestedOpportunities.map((item) => (
                      <div className="insight-item" key={item.id}>
                        <strong>{item.title}</strong>
                        <span>
                          {item.company} · {item.matches} potential matches
                        </span>
                        <p>{item.rationale}</p>
                      </div>
                    ))}
                  </div>
                </article>
              </section>
            </>
          )}

          <footer className="dashboard-footer">
            AI assists. Humans decide.
          </footer>
        </main>
      </div>
    </div>
  );
}

export default App;

