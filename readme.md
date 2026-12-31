# CityCare Multispeciality Hospital Chatbot

A full-stack AI-powered hospital information assistant built using **React, TypeScript, Tailwind CSS, FastAPI, Python, Groq API, Streamlit, and the Model Context Protocol (MCP)**.

CityCare provides a conversational interface for exploring hospital information, including departments, doctors, consultation fees, OPD timings, laboratory tests, facilities, and general hospital FAQs.

> **Disclaimer:** CityCare is a fictional demonstration hospital. All doctors, prices, timings, facilities, contact details, and appointment workflows use sample data for educational and testing purposes only. The chatbot does not provide professional medical advice.

**GitHub Repository:** [CityCare Hospital Chatbot](https://github.com/Noorahmedks-2103/CityCare-Hospital-Chatbot)

---

## Screenshots

### Home Page
![CityCare Homepage](screenshots/home.png)

### AI Chat Assistant
![AI Chatbot](screenshots/chat.png)

### Hospital Departments
![Departments](screenshots/departments.png)

### Laboratory Information
![Laboratory](screenshots/laboratory.png)

### Hospital Information
![Hospital Information](screenshots/hospital.png)

### Appointment Booking
![Appointment Booking](screenshots/appointment.png)

---

## Features

### AI Chat Assistant
- Conversational hospital information assistant powered by Groq.
- Context-aware responses and follow-up questions.
- Suggested prompts and typing indicator.
- Chat history saved in the browser.
- Thumbs-up and thumbs-down feedback.
- Voice input in supported browsers.
- Medical safety, emergency, and self-harm safety responses.
- Response validation for unsupported doctor names, prices, timings, emails, and phone numbers.
- Uses MCP tools to retrieve structured hospital information.

### Hospital Information
- Browse hospital departments and doctors.
- Search doctors by department.
- View doctor profiles, qualifications, and consultation fees.
- Check recurring doctor schedules.
- Filter doctors by available days.
- Unified search across doctors, laboratory tests, and FAQs.
- View OPD timings and hospital facilities.
- Explore insurance information, policies, and FAQs.
- Laboratory test preparation checklist.

### Demonstration Tools
- Appointment booking request workflow with confirmation, cancellation, and history.
- Feedback form.
- Fictional hospital map.

### User Interface
- Responsive React and TypeScript frontend.
- Navy and teal healthcare-inspired design.
- Light and dark themes.
- Desktop navigation and mobile bottom navigation.
- Separate Streamlit chatbot interface.

---

## Architecture

```text
                    React Frontend
                      Port 5173
                          |
                          v
                    FastAPI Backend
                      Port 8001
                          |
                 +--------+--------+
                 |                 |
                 v                 v
             chatbot.py       Hospital Data
                 |             Endpoints
          +------+------+
          |             |
          v             v
       Groq API     MCP Client
                        |
                        v
                Hospital MCP Server
                    Port 8000
                        |
                        v
                 clinic_data.json


                Streamlit Interface
                     app.py
                        |
                        v
                    chatbot.py
```

The React frontend communicates with FastAPI through REST API endpoints.

The chatbot uses Groq for language generation and the Hospital MCP server to retrieve structured hospital information through tools.

Hospital information pages retrieve data directly through FastAPI without requiring the language model.

The Streamlit interface provides an alternative frontend using the same chatbot implementation.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Tailwind CSS, Vite |
| Backend | Python 3.12, FastAPI, Uvicorn |
| AI | Groq API (`openai/gpt-oss-120b` by default) |
| AI Integration | Model Context Protocol (MCP) |
| Data | JSON |
| Alternative Interface | Streamlit |
| Environment Configuration | Python-dotenv |

---

## Project Structure

```text
CityCare-Hospital-Chatbot/
│
├── backend/                 # FastAPI application
├── frontend/                # React application
├── hospital_mcp/            # Hospital MCP server
├── screenshots/             # README screenshots
│   ├── home.png
│   ├── chat.png
│   ├── departments.png
│   ├── laboratory.png
│   ├── hospital.png
│   └── appointment.png
│
├── tests/                   # Backend tests
│
├── app.py                   # Streamlit interface
├── chatbot.py               # Chat logic and safety checks
├── clinic_data.json         # Sample hospital dataset
├── requirements.txt         # Python dependencies
├── render.yaml              # Deployment configuration
├── start.bat                # Windows startup script
├── .gitignore
└── readme.md
```

---

## Prerequisites

Make sure the following are installed:

- Python 3.12
- Node.js 20.19 or newer
- npm
- Git
- Groq API key
- Internet connection

---

## Installation and Setup

### 1. Clone the Repository

Open PowerShell and run:

```powershell
git clone https://github.com/Noorahmedks-2103/CityCare-Hospital-Chatbot.git

cd CityCare-Hospital-Chatbot
```

### 2. Create a Virtual Environment

```powershell
python -m venv venv
```

Activate the virtual environment:

```powershell
.\venv\Scripts\Activate.ps1
```

### 3. Install Python Dependencies

```powershell
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create a `.env` file in the project root directory.

Add the following configuration:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
MCP_SERVER_URL=http://127.0.0.1:8000/mcp
```

Replace `your_groq_api_key` with your own Groq API key.

**Security:** Never upload your `.env` file or expose your API key on GitHub. Each developer should configure their own credentials.

---

## Running the Application

The full-stack application requires three separate terminals.

All commands below assume you are in the project root directory.

### Terminal 1: Start the Hospital MCP Server

```powershell
.\venv\Scripts\python.exe hospital_mcp\server.py
```

The MCP server runs at:

```text
http://127.0.0.1:8000/mcp
```

Keep this terminal running.

### Terminal 2: Start the FastAPI Backend

```powershell
.\venv\Scripts\python.exe -m uvicorn backend.api:app --host 127.0.0.1 --port 8001
```

API base URL:

```text
http://127.0.0.1:8001
```

Interactive API documentation:

[http://127.0.0.1:8001/docs](http://127.0.0.1:8001/docs)

### Terminal 3: Start the React Frontend

```powershell
cd frontend

npm.cmd install

npm.cmd run dev
```

Open the application:

[http://localhost:5173](http://localhost:5173)

---

## Running the Streamlit Interface

The Streamlit interface can be started separately.

Keep the Hospital MCP server running and open another terminal in the project root:

```powershell
.\venv\Scripts\python.exe -m streamlit run app.py
```

Streamlit will display its local application URL in the terminal.

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | API, MCP reachability, and Groq key configuration |
| POST | `/api/chat` | Send a chatbot message |
| GET | `/api/departments` | Retrieve department information |
| GET | `/api/doctors` | Retrieve doctor information |
| GET | `/api/laboratory` | Retrieve laboratory information |
| GET | `/api/hospital-info` | Retrieve hospital information, insurance, policies, and FAQs |

Additional appointment endpoints are provided through the appointments router.

---

## Hospital MCP Tools

The Hospital MCP server exposes tools that retrieve structured information from `clinic_data.json`.

Available tools:

1. `list_departments`
2. `search_doctors`
3. `recommend_department`
4. `get_doctor_profile`
5. `check_doctor_availability`
6. `get_opd_timings`
7. `get_emergency_guidance`
8. `search_lab_tests`
9. `list_all_doctors`
10. `get_hospital_information`
11. `get_facilities`
12. `get_insurance_information`
13. `get_hospital_policies`
14. `search_faqs`

These tools allow the chatbot to retrieve relevant hospital information rather than relying entirely on the language model's general knowledge.

---

## Data Source

The project uses `clinic_data.json` as its structured hospital information source.

The dataset contains:

- Hospital information
- Departments
- Doctors and qualifications
- Consultation fees
- Recurring doctor schedules
- OPD timings
- Laboratory tests
- Medical facilities
- Insurance information
- Hospital FAQs
- Hospital policies

---

## Testing

Install the testing dependencies:

```powershell
.\venv\Scripts\python.exe -m pip install pytest httpx
```

Run backend tests:

```powershell
.\venv\Scripts\python.exe -m pytest tests
```

Build the frontend:

```powershell
cd frontend

npm.cmd run build
```

---

## Limitations

- CityCare is a fictional demonstration project.
- Doctor schedules are recurring schedules, not live appointment slots.
- Appointment requests do not reach a real hospital or guarantee an appointment.
- Appointment requests are stored locally in `backend/appointment_requests.json`.
- Appointment request data may contain names and phone numbers and is not encrypted.
- Insurance coverage is not verified.
- Laboratory preparation information is sample information and is not clinically verified.
- The chatbot does not diagnose medical conditions or prescribe medicines.
- Response validation cannot guarantee that every incorrect AI-generated statement is detected.
- There is no authentication system.
- This project is intended for local demonstration and testing, not production healthcare use.

---

## Future Scope

Potential future enhancements include:

- Multilingual support.
- User authentication and login.
- Improved appointment management.
- Medical report management.
- Notifications and reminders.
- Online consultation functionality.
- Additional healthcare data integrations.

---

## Author

**Kurnipalli Shaik Noor Ahamad**

B.Tech Computer Science and Engineering

GitHub: [Noorahmedks-2103](https://github.com/Noorahmedks-2103)

**Project:** CityCare Multispeciality Hospital Chatbot

---

*Developed as a full-stack AI-powered hospital information assistant demonstration project.*