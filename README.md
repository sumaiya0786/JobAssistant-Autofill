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
