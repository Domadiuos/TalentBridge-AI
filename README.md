# TalentBridge AI

**AI-Powered Student Skills Assessment and Development Platform**

TalentBridge AI is a platform designed to help identify students' skills, assess competency gaps, and guide their professional development through structured, AI-assisted learning plans and evidence-based evaluation.

The platform connects students, quality reviewers, and engineers in one workflow to support continuous skills development and better alignment between academic capabilities and industry needs.

## Key Features

- **Student Profiles:** Organize student information, skills, and development goals.
- **AI-Assisted Assessment:** Analyze skill gaps and generate development recommendations.
- **Development Requests:** Allow students to submit requests for personalized development plans.
- **Quality Review:** Enable reviewers to evaluate and review proposed development plans.
- **Engineer Review:** Support technical review and approval of development tasks.
- **Evidence Submission:** Allow students to submit certificates, projects, and supporting documents.
- **Evidence Verification:** Track evidence through submission, review, rejection, and verification.
- **Plan Versioning:** Preserve previous plan versions and support publishing revised plans.
- **Audit Logging:** Maintain records of important workflow actions.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React |
| Frontend Tooling | Vite |
| Backend | ASP.NET Core Web API |
| Programming Language | C# |
| Database | SQL Server |
| AI Integration | Google Gemini |

## Project Structure

```text
TalentBridge/
│
├── backend/
│   ├── TalentBridge.Api/
│   │   ├── Controllers/
│   │   ├── Services/
│   │   ├── appsettings.example.json
│   │   └── ...
│   ├── InitialWorkflowSchema.sql
│   ├── SeedDemoData.sql
│   └── ...
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have the following installed:

- [.NET SDK](https://dotnet.microsoft.com/download)
- [Node.js](https://nodejs.org/)
- SQL Server
- A Google Gemini API key for AI-powered functionality
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Domadiuos/TalentBridge-AI.git
cd TalentBridge
```

### 2. Configure the Backend

Navigate to the API project:

```powershell
cd backend/TalentBridge.Api
```

Create your local development configuration from the example:

```powershell
Copy-Item appsettings.example.json appsettings.Development.json
```

Update `appsettings.Development.json` with your own configuration:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "YOUR_SQL_SERVER_CONNECTION_STRING"
  },
  "Gemini": {
    "ApiKey": "YOUR_GEMINI_API_KEY",
    "Model": "YOUR_GEMINI_MODEL"
  }
}
```

Use the actual Gemini model supported by your API configuration.

**Important:** Never commit API keys, passwords, or private connection strings to GitHub.

### 3. Set Up the Database

1. Create a SQL Server database.
2. Execute `backend/InitialWorkflowSchema.sql` against your database.
3. Apply `backend/TalentBridge.Api/AddTaskEvidenceLink.sql` if the schema does not already include the evidence-link changes.
4. Execute `backend/SeedDemoData.sql` to insert the sample demonstration data.
5. Make sure the connection string points to the database you configured.

### 4. Run the Backend

Open a terminal:

```powershell
cd backend/TalentBridge.Api
dotnet restore
dotnet run --urls "http://localhost:5299"
```

Backend API:

`http://localhost:5299`

### 5. Run the Frontend

Open another terminal:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Frontend development server:

`http://localhost:5173`

Open the frontend URL in your browser.

## Main Workflow

TalentBridge AI supports a structured development lifecycle:

1. Student creates a profile and identifies development goals.
2. Student submits a development request.
3. AI assists in identifying skill gaps and suggesting development activities.
4. Quality reviewers evaluate the proposed development plan.
5. Engineers review technical requirements and development tasks.
6. Students submit supporting evidence for completed tasks.
7. Engineers review submitted evidence and provide feedback.
8. Verified evidence contributes to tracking the student's development progress.

## Evidence and Plan Management

The platform supports:

- Evidence submission and resubmission.
- Engineer verification and rejection with feedback.
- Multiple development plan versions.
- Publishing revised plans while preserving previous versions.
- Audit records for important workflow transitions.

AI supports assessment and recommendations, while final review and verification remain part of the human review workflow.

## Demo Data

The repository includes SQL scripts for setting up demonstration data.

The sample data is intended for development and demonstration purposes, not as real student records.

## Security Notes

- Keep `appsettings.Development.json` local.
- Never commit API keys or database credentials.
- Use environment-specific configuration for deployment.
- Do not use demonstration credentials or sample data in production.

## Project Status

TalentBridge AI is an active development project. Features and documentation may evolve as the platform continues to improve.

## Future Improvements

Potential future enhancements include:

- Factory and industry integrations.
- Notifications and automated reminders.
- Advanced analytics and reporting.
- Integration with external training platforms.
- Integration with recruitment and job platforms.

## Repository

[https://github.com/Domadiuos/TalentBridge-AI](https://github.com/Domadiuos/TalentBridge-AI)

## License

No license has been specified yet. All rights remain with the project owner unless a license is added.