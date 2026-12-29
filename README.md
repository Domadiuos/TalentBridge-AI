<div align="center">

<img src="assets/talentbridge-banner.svg" alt="TalentBridge AI — From student evidence to guided development" width="100%"/>

<br/>

**AI-assisted student skills assessment and development planning**

[Project Overview](#overview) · [Core Workflow](#how-it-works) · [Architecture](#architecture) · [My Contribution](#team-and-contribution) · [Run Locally](#run-locally)

<br/>

![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![ASP.NET Core](https://img.shields.io/badge/ASP.NET%20Core-.NET%2010-512BD4?logo=dotnet&logoColor=white)
![SQL Server](https://img.shields.io/badge/SQL%20Server-Database-CC2927?logo=microsoftsqlserver&logoColor=white)
![Google Gemini](https://img.shields.io/badge/AI-Google%20Gemini-4285F4?logo=googlegemini&logoColor=white)

</div>

---

## Overview

TalentBridge AI is a student development platform built to connect **what students can demonstrate** with **what they can work toward next**.

It brings student profiles, project and certificate evidence, AI-assisted skill-gap analysis, development plans, and human review into one workflow. Instead of treating an AI response as a final assessment, the platform keeps quality reviewers and engineers involved in evaluating and shaping each development plan.

The project was developed by a team of five for **INNOVET III – TVET ReAImagined**.

## How it works

```mermaid
flowchart TD
    A["Student profile, projects & evidence"] --> B["AI-assisted profile analysis"]
    B --> C["Development request"]
    C --> D["Quality Team review"]
    D --> E["Engineer review"]
    E --> F["Development plan & tasks"]
    F --> G["Student submits evidence"]
    G --> H["Engineer verifies or requests revision"]
    H -->|Verified| I["Track development progress"]
    H -->|Revision requested| G
```

### Main capabilities

| Capability | What it supports |
| --- | --- |
| **Student profiles** | Student information, interests, career goals, projects, and submitted evidence |
| **AI-assisted analysis** | Gemini-generated summaries, evidence-grounded skills, development areas, and opportunity suggestions |
| **Development requests** | A structured request for an individual development plan |
| **Quality review** | Review, revise, or reject a proposed development direction |
| **Engineer workflow** | Prepare technical tasks, add priorities and due dates, and publish a plan |
| **Evidence lifecycle** | Submit evidence, review it, approve it, or request a revision with feedback |
| **Plan versioning** | Keep earlier plans while publishing revised versions |
| **Audit trail** | Record important workflow actions |

## AI with human review

Google Gemini assists with analyzing a student's profile and identifying possible skill gaps and development opportunities.

The integration is designed around evidence-aware output:
- Recommendations should reference evidence supplied in the student profile.
- Missing evidence should not be invented.
- Self-reported or unverified evidence must not be presented as verified.
- AI suggestions support the review process; they do not make hiring, admission, rejection, or certification decisions.

**AI assists. Humans decide.**

## Architecture

TalentBridge AI uses a React single-page frontend and an ASP.NET Core Web API backed by SQL Server. The frontend communicates with the API through the `/api` routes; the Vite development server proxies those requests to the local backend.

```mermaid
flowchart LR
    Student["Student Portal"]
    Quality["Quality Team Portal"]
    Engineer["Engineer Portal"]
    Dashboard["Overview Dashboard"]

    Student --> React["React + TypeScript<br/>Vite"]
    Quality --> React
    Engineer --> React
    Dashboard --> React

    React -->|HTTP /api| API["ASP.NET Core Web API"]
    API --> DB[("SQL Server")]
    API --> Gemini["Google Gemini API"]
```

### Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, React Router |
| Frontend tooling | Vite 8 |
| Backend | C#, ASP.NET Core Web API, .NET 10 |
| Data access | Entity Framework Core, SQL Server |
| AI integration | Google Gemini API |
| Database setup | SQL schema and demo seed scripts |

## Team and contribution

**Team size:** 5

**My role:** Team Leader · Frontend · Backend · AI Integration

I was selected as the team leader by the Software Department and contributed across the application:

- Built frontend features using **React and Vite**.
- Developed backend functionality using **C# and ASP.NET Core Web API**.
- Worked with **SQL Server** for application data.
- Integrated **Google Gemini** to support student skill-gap analysis and development recommendations.
- Coordinated the team's work during the project build.

The result was a team achievement, not an individual project.

## Recognition

<table>
  <tr>
    <td>
      <strong>3rd Place</strong><br/>
      INNOVET III – TVET ReAImagined<br/>
      <sub>School level and Ministry level</sub>
    </td>
    <td>
      <strong>9 November 2026</strong><br/>
      Ministry of Education<br/>
      <sub>New Administrative Capital, Egypt</sub>
    </td>
  </tr>
</table>

## Project structure

```text
TalentBridge-AI/
├── backend/
│   ├── InitialWorkflowSchema.sql
│   ├── SeedDemoData.sql
│   └── TalentBridge.Api/
│       ├── Controllers/
│       ├── Data/
│       ├── Migrations/
│       ├── Models/
│       ├── Services/
│       └── appsettings.example.json
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── data/
│       ├── types/
│       ├── App.tsx
│       └── main.tsx
├── TalentBridge.slnx
└── README.md
```

## Run locally

### Prerequisites

- .NET 10 SDK
- Node.js and npm
- SQL Server
- A Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/Domadiuos/TalentBridge-AI.git
cd TalentBridge-AI
```

### 2. Configure SQL Server and the backend

Create a database in SQL Server, then execute:

1. `backend/InitialWorkflowSchema.sql`
2. `backend/TalentBridge.Api/AddTaskEvidenceLink.sql` if the evidence-link column is not already present
3. `backend/SeedDemoData.sql` to add fictional demonstration records

Create `backend/TalentBridge.Api/appsettings.Development.json` using `appsettings.example.json` as a template, then set your own SQL Server connection string and Gemini API key/model.

Do not commit local settings, API keys, or database credentials.

### 3. Start the API

From the repository root:

```bash
cd backend/TalentBridge.Api
dotnet restore
dotnet run --urls "http://localhost:5299"
```

### 4. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

The Vite development server forwards `/api` requests to the backend at `http://localhost:5299`.

## Demo data note

The overview dashboard currently uses fictional sample data from `frontend/src/data/mockData.ts`. Its names, activity feed, project figures, and summary metrics are illustrative and should not be interpreted as live platform statistics or real student records. The backend also includes a separate SQL seed script for demonstration workflows.

## Project context

- **Program:** INNOVET III – TVET ReAImagined
- **Team:** 5 members
- **Role:** Team Leader · Frontend · Backend · AI Integration
- **Recognition:** 3rd place at school and Ministry levels
- **Built with:** React, Vite, C#, ASP.NET Core Web API, SQL Server, and Google Gemini

---

<div align="center">

**TalentBridge AI**  
Turning student evidence into clearer development pathways.

</div>
