import { useState } from 'react';

interface Skill {
  name: string;
  evidence: string;
  confidence: 'High' | 'Medium' | 'Low';
}

interface AnalysisResult {
  summary: string;
  skills: Skill[];
  developmentAreas: string[];
  opportunityMatch: {
    title: string;
    matchReason: string;
  };
}

const sampleDescription = `Mechatronics Engineering student with hands-on experience.
Built an Arduino-based smart irrigation prototype using C++ and soil moisture sensors.
Worked with two classmates on basic circuit design and sensor integration.
Interested in embedded systems and industrial automation.`;

function AIAnalysisPage() {
  const [description, setDescription] = useState(sampleDescription);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const analyzeStudent = async () => {
    if (!description.trim()) {
      setError('Please enter a student description first.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentDescription: description,
        }),
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Request failed: ${response.status}`);
      }

      const data: AnalysisResult = await response.json();
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong while analyzing the student.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ai-page">
      <div className="ai-page__intro">
        <div>
          <p className="dashboard__eyebrow">INTELLIGENCE ENGINE</p>
          <h2>AI Student Analysis</h2>
          <p>
            Turn student experience into evidence-based skills and
            opportunity insights.
          </p>
        </div>
        <span className="ai-page__badge">
          <span /> Gemini AI
        </span>
      </div>

      <section className="panel ai-input-panel">
        <div className="panel__heading">
          <div>
            <h2>Student Information</h2>
            <p>Enter a profile, CV summary, or project experience.</p>
          </div>
        </div>

        <textarea
          className="ai-textarea"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Describe the student's education, projects, skills, and experience..."
          rows={7}
        />

        <div className="ai-input-footer">
          <span>AI will only extract skills supported by the description.</span>
          <button
            className="ai-analyze-button"
            onClick={analyzeStudent}
            disabled={loading}
          >
            {loading ? 'Analyzing...' : '✦ Analyze with AI'}
          </button>
        </div>

        {loading && (
          <div className="ai-loading">
            <span className="ai-spinner" />
            Gemini is analyzing the student profile...
          </div>
        )}

        {error && <div className="ai-error">{error}</div>}
      </section>

      {result && (
        <div className="ai-results">
          <section className="panel ai-result-panel">
            <div className="ai-section-title">
              <span>✦</span>
              <div>
                <h2>AI Summary</h2>
                <p>Student profile overview</p>
              </div>
            </div>
            <p className="ai-summary">{result.summary}</p>
          </section>

          <section className="panel ai-result-panel">
            <div className="ai-section-title">
              <span>◇</span>
              <div>
                <h2>Extracted Skills</h2>
                <p>Skills identified from documented evidence</p>
              </div>
            </div>

            <div className="ai-skills-list">
              {result.skills.map((skill, index) => (
                <article className="ai-skill-card" key={`${skill.name}-${index}`}>
                  <div className="ai-skill-top">
                    <strong>{skill.name}</strong>
                    <span className={`ai-confidence ai-confidence--${skill.confidence.toLowerCase()}`}>
                      {skill.confidence} confidence
                    </span>
                  </div>
                  <p>{skill.evidence}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="panel ai-result-panel">
            <div className="ai-section-title">
              <span>↗</span>
              <div>
                <h2>Development Areas</h2>
                <p>Suggested areas for further growth</p>
              </div>
            </div>

            <ul className="ai-development-list">
              {result.developmentAreas.map((area, index) => (
                <li key={index}>{area}</li>
              ))}
            </ul>
          </section>

          <section className="panel ai-match-panel">
            <div className="ai-section-title">
              <span>◎</span>
              <div>
                <h2>Opportunity Match</h2>
                <p>Suggested opportunity based on the profile</p>
              </div>
            </div>
            <h3>{result.opportunityMatch.title}</h3>
            <p>{result.opportunityMatch.matchReason}</p>
          </section>

          <p className="ai-disclaimer">
            AI assists. Humans decide. These insights support human review
            and do not make hiring or acceptance decisions.
          </p>
        </div>
      )}
    </div>
  );
}

export default AIAnalysisPage;
