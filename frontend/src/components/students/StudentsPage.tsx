import { useMemo, useState } from "react";
import Icon from "../common/Icon";
import { topStudents } from "../../data/mockData";

export default function StudentsPage() {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All departments");
  const [selectedStudent, setSelectedStudent] = useState<
    (typeof topStudents)[number] | null
  >(null);

  const departments = [
    "All departments",
    ...new Set(topStudents.map((student) => student.department)),
  ];

  const filteredStudents = useMemo(() => {
    return topStudents.filter((student) => {
      const searchTerm = search.toLowerCase();

      const matchesSearch =
        student.name.toLowerCase().includes(searchTerm) ||
        student.department.toLowerCase().includes(searchTerm) ||
        student.skills.some((skill) =>
          skill.toLowerCase().includes(searchTerm),
        );

      const matchesDepartment =
        department === "All departments" || student.department === department;

      return matchesSearch && matchesDepartment;
    });
  }, [search, department]);

  return (
    <section className="students-page">
      <div className="students-page__intro">
        <div>
          <span className="dashboard__eyebrow">TALENT DIRECTORY</span>
          <h2>Students Directory</h2>
          <p>Explore student profiles, skills, and development progress.</p>
        </div>

        <div className="students-page__count">
          <Icon name="students" size={20} />
          <strong>{filteredStudents.length}</strong>
          <span>Students</span>
        </div>
      </div>

      <div className="students-toolbar">
        <div className="students-search">
          <Icon name="search" size={19} />
          <input
            type="search"
            placeholder="Search by name, department, or skill..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={department}
          onChange={(event) => setDepartment(event.target.value)}
          aria-label="Filter by department"
        >
          {departments.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <div className="students-table-wrapper">
        <table className="students-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Department</th>
              <th>Skills</th>
              <th>Profile Completion</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredStudents.map((student) => (
              <tr key={student.id}>
                <td>
                  <div className="students-table__name">
                    <span>
                      {student.name
                        .split(" ")
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join("")}
                    </span>
                    <strong>{student.name}</strong>
                  </div>
                </td>

                <td>{student.department}</td>

                <td>
                  <div className="students-table__skills">
                    {student.skills.slice(0, 3).map((skill) => (
                      <span key={skill}>{skill}</span>
                    ))}
                  </div>
                </td>

                <td>
                  <div className="students-table__progress">
                    <strong>{student.progress}%</strong>
                    <div className="progress-track">
                      <div style={{ width: `${student.progress}%` }} />
                    </div>
                  </div>
                </td>

                <td>
                  <button
                    type="button"
                    className="students-view-button"
                    onClick={() => setSelectedStudent(student)}
                  >
                    View Profile
                    <Icon name="arrowUp" size={14} />
                  </button>
                </td>
              </tr>
            ))}

            {filteredStudents.length === 0 && (
              <tr>
                <td colSpan={5} className="students-empty">
                  No students found. Try another search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedStudent && (
        <div
          className="student-profile-overlay"
          onClick={() => setSelectedStudent(null)}
        >
          <section
            className="student-profile"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedStudent.name} profile`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="student-profile__header">
              <div className="student-profile__identity">
                <div className="student-profile__avatar">
                  {selectedStudent.name
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")}
                </div>

                <div>
                  <span className="dashboard__eyebrow">STUDENT PROFILE</span>
                  <h2>{selectedStudent.name}</h2>
                  <p>{selectedStudent.department}</p>
                </div>
              </div>

              <button
                type="button"
                className="student-profile__close"
                aria-label="Close profile"
                onClick={() => setSelectedStudent(null)}
              >
                <Icon name="close" size={20} />
              </button>
            </div>

            <div className="student-profile__content">
              <article className="student-profile__card">
                <div className="student-profile__section-heading">
                  <Icon name="overview" size={19} />
                  <h3>Profile Overview</h3>
                </div>

                <p className="student-profile__description">
                  This profile currently contains the student's department,
                  documented skills, and profile completion progress.
                </p>

                <div className="student-profile__completion">
                  <div>
                    <span>Profile Completion</span>
                    <strong>{selectedStudent.progress}%</strong>
                  </div>

                  <div className="progress-track">
                    <div
                      style={{
                        width: `${selectedStudent.progress}%`,
                      }}
                    />
                  </div>
                </div>
              </article>

              <article className="student-profile__card">
                <div className="student-profile__section-heading">
                  <Icon name="skills" size={19} />
                  <h3>Documented Skills</h3>
                  <span className="student-profile__badge">
                    {selectedStudent.skills.length}
                  </span>
                </div>

                {selectedStudent.skills.length > 0 ? (
                  <div className="student-profile__skills">
                    {selectedStudent.skills.map((skill) => (
                      <span key={skill}>{skill}</span>
                    ))}
                  </div>
                ) : (
                  <p className="student-profile__description">
                    No skills have been documented yet.
                  </p>
                )}
              </article>

              <article className="student-profile__card student-profile__coming-soon">
                <div className="student-profile__section-heading">
                  <Icon name="projects" size={19} />
                  <h3>Projects & Certificates</h3>
                </div>
                <p>
                  Project history and certificates will appear here when this
                  information is added to the student record.
                </p>
              </article>

              <article className="student-profile__card student-profile__coming-soon">
                <div className="student-profile__section-heading">
                  <Icon name="message" size={19} />
                  <h3>Engineer Feedback</h3>
                </div>
                <p>
                  Engineer feedback and development recommendations will be
                  available in a future version.
                </p>
              </article>
            </div>

            <div className="student-profile__footer">
              <span>TalentBridge AI · Demo Profile</span>
              <button type="button" onClick={() => setSelectedStudent(null)}>
                Close Profile
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
