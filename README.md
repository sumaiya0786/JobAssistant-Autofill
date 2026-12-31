# JobAssist – AI Job Application Assistant

**Live Demo:** https://jobassist-frontend-02.onrender.com  
**GitHub Repository:** https://github.com/sumaiya0786/JobAssistant-Autofill

JobAssist is a full-stack AI-powered job application assistant designed to simplify the job application process. It combines a Chrome Extension, React-based Web Dashboard, and Node.js backend with Google Gemini API integration for intelligent job description analysis and application assistance.

## Features

### 1. Chrome Extension (`/extension`)

Built using Chrome Manifest V3 and Vanilla JavaScript.

- Automatically detects job application form fields.
- Smart autofill using saved profile information.
- Dynamic form field mapping.
- Helps users analyze job descriptions and identify relevant skills.
- Uses Chrome Storage API for storing profile and authentication data.
- Allows users to review filled information before submitting applications.

### 2. Web Dashboard (`/frontend`)

Built using React.js.

- User registration and login.
- Profile management.
- Resume management.
- Gemini-powered job description analysis.
- Job application tracking.
- Application analytics and dashboard insights.

### 3. Backend (`/server`)

Built using Node.js, Express.js, and Mongoose.

- RESTful API architecture.
- JWT-based authentication.
- MongoDB database integration.
- Centralized AI service layer.
- Google Gemini API integration.
- Resume parsing and form mapping services.
- Protected API endpoints.

## How it works

JobAssist combines a browser-side autofill engine with an authenticated backend. The Chrome extension detects and maps form fields locally first, while the server handles profile synchronization, PDF resume parsing, job description analysis, matching, and application tracking.

![JobAssist system architecture and workflow](docs/jobassist-architecture.webp)

<details>
<summary>View detailed interactive architecture diagram</summary>

```mermaid
flowchart TB
    USER(["Job seeker"])
    USER --> WEB["React web dashboard<br/>Profile, resume, job analyzer, tracker"]
    USER --> EXT["Chrome extension (Manifest V3)<br/>Job application page"]

    WEB <-->|"HTTPS REST + JWT"| API["Node.js + Express API<br/>Authentication and user-scoped routes"]
    EXT <-->|"Profile sync and job analysis"| API

    EXT --> DETECT["DOM field detection<br/>Local rule-based mapping"]
    DETECT --> CHECK{"Confident, safe field?"}
    CHECK -->|Yes| FILL["Fill empty fields using saved profile"]
    CHECK -->|"Unclear labels"| MAP["Backend form mapping<br/>Rule-based fallback via REST"]
    MAP -->|"If safely resolved"| FILL
    CHECK -->|"Sensitive or already filled"| REVIEW["User reviews all fields<br/>Manual submission only"]
    MAP -->|"Still unclear"| REVIEW
    FILL --> REVIEW

    API <--> DATA["Profile, resume and application services<br/>PDF parsing and tracking"]
    DATA <--> DB[("MongoDB Atlas<br/>User profiles, resumes, jobs, applications")]

    API --> JOB["Job description analysis<br/>User-scoped response cache"]
    JOB --> PROVIDER{"AI_PROVIDER"}
    PROVIDER -->|"gemini"| GEM["Google Gemini API<br/>Structured job requirements"]
    PROVIDER -->|"mock"| RULE["Deterministic keyword extraction"]
    GEM --> MATCH["Resume-job matching engine<br/>70% skills · 15% education · 15% experience"]
    RULE --> MATCH
    DB -->|"Profile and active parsed resume"| MATCH
    MATCH --> RESULT["Match score, skill gaps and suggestions"]
    RESULT -->|"JSON via API"| WEB

    classDef client fill:#10283b,stroke:#38bdf8,color:#eaf8ff
    classDef backend fill:#192336,stroke:#818cf8,color:#eef2ff
    classDef ai fill:#29223d,stroke:#a78bfa,color:#f5f0ff
    classDef success fill:#12352d,stroke:#34d399,color:#d1fae5
    classDef database fill:#172e2a,stroke:#2dd4bf,color:#e0fff8
    class USER,WEB,EXT,DETECT,CHECK client
    class API,DATA,MAP backend
    class JOB,PROVIDER,GEM,RULE,MATCH ai
    class DB database
    class FILL,REVIEW,RESULT success
```

</details>

- **Smart autofill:** The browser fills confident, supported fields from the user's saved profile. Only unresolved, non-sensitive field descriptors are sent to the backend rule-based mapper; existing values and sensitive fields are left for manual review.
- **Job analysis:** The configured AI provider extracts the job requirements using Gemini or the deterministic mock extractor. The matching engine independently compares those requirements with actual profile and resume information.
- **Match score:** A transparent weighted calculation combines skills (70%), education (15%), and experience (15%). It is an advisory estimate, not an employer's hiring decision.
- **Data and control:** JWT-protected API routes scope data by user, and the Gemini API key stays on the backend. The user reviews and submits every application manually. Google sign-in is optional and requires OAuth configuration.

## Tech Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, HTML5, CSS3, JavaScript |
| Chrome Extension | JavaScript, Chrome Manifest V3, Chrome APIs |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcryptjs |
| AI Integration | Google Gemini API, `@google/genai` |
| Resume Parsing | pdf-parse |
| Deployment | Render, Vercel |

## Gemini AI Integration

JobAssist integrates Google's Gemini API through a dedicated backend service located at:

`server/services/geminiService.js`

The integration uses the official `@google/genai` SDK and the `gemini-3.6-flash` model.

### Job Description Analysis

Gemini analyzes job descriptions and extracts structured information, including:

- Job title and company name.
- Required and preferred skills.
- Education requirements.
- Experience requirements.
- Job responsibilities.
- Job location.
- Relevant keywords and technologies.

The analysis is returned in structured JSON format, making it easier for the frontend to display and use the extracted information.

### AI Service Architecture

The application uses a centralized service layer to manage AI-related functionality.

- **Job Description Analysis:** Powered by the Google Gemini API.
- **Resume Analysis:** Handled by the existing resume parsing service.
- **Form Mapping:** Handled by the existing form-mapping service.

The Gemini API key is stored in backend environment variables and is never exposed to the frontend or Chrome Extension.

## Project Structure

```text
JobAssistant-Autofill/
│
├── extension/
│   ├── manifest.json
│   ├── popup/
│   ├── content/
│   └── background/
│
├── frontend/
│   ├── public/
│   └── src/
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   │   ├── geminiService.js
│   │   └── resumeService.js
│   ├── utils/
│   └── server.js
│
└── README.md
```

## Run Locally

### 1. Clone the Repository

```bash
git clone https://github.com/sumaiya0786/JobAssistant-Autofill.git
cd JobAssistant-Autofill
```

### 2. Backend Setup

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
MONGO_URL=your_mongodb_atlas_connection_string
DB_NAME=jobassistant
JWT_SECRET=your_secure_random_secret
NODE_PORT=5001

AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.6-flash
```

Start the backend:

```bash
node server.js
```

Backend URL:

```text
http://localhost:5001
```

Health check:

```text
http://localhost:5001/api/health
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the `frontend` directory:

```env
REACT_APP_BACKEND_URL=http://localhost:5001
```

Start the frontend:

```bash
npm start
```

### 4. Chrome Extension Setup

1. Open `chrome://extensions` in Google Chrome.
2. Enable Developer Mode.
3. Click **Load unpacked**.
4. Select the project's `extension` folder.
5. Open the JobAssist extension.
6. Configure the backend URL and sign in.
7. Visit a job application page.
8. Use the JobAssist autofill functionality.

The extension assists with filling application forms but never automatically submits applications.

## API Endpoints

The backend exposes REST APIs under the `/api` base path.

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/health` | GET | Backend health check |
| `/api/auth/register` | POST | User registration |
| `/api/auth/login` | POST | User login |
| `/api/ai/job-analysis` | POST | Gemini-powered job description analysis |
| `/api/ai/resume-analysis` | POST | Resume analysis |
| `/api/ai/form-mapping` | POST | Application form field mapping |

AI routes require authentication.

## Deployment

### Backend – Render

Deploy the Node.js backend as a Render Web Service and configure:

```env
MONGO_URL=your_mongodb_atlas_connection_string
DB_NAME=jobassistant
JWT_SECRET=your_secure_random_secret
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.6-flash
```

### Database – MongoDB Atlas

MongoDB Atlas stores user profiles, application information, and other application data.

### Frontend – Render

Deploy the React frontend separately and configure its backend API URL.

### Chrome Extension

The extension can be loaded locally using Chrome Developer Mode and prepared for Chrome Web Store submission.

## Security

- JWT-based authentication for protected routes.
- Password hashing using bcryptjs.
- Gemini API credentials remain on the backend.
- Environment variables protect sensitive configuration.
- The extension never receives the Gemini API key.
- Users review autofilled information before submitting applications.

## Future Enhancements

- Gemini-powered resume analysis and job matching.
- Personalized job recommendations.
- Advanced application analytics.
- Improved browser compatibility.
- Chrome Web Store publication.

---

**JobAssist** combines full-stack development, browser automation, and generative AI to make the job application process smarter and more efficient.
