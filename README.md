# TalentFlow

TalentFlow is a web-based platform for managing jobs, candidates, and assessments efficiently.  
It provides functionalities like job posting, candidate tracking, assessment creation, and evaluation – all in one place.

---

## Features

- **Job Management**: Create, update, and reorder job postings.
- **Candidate Management**: Track candidates by stage, job, and search.
- **Assessment Builder**: Create customizable assessments with sections, questions, and live preview.
- **Authentication**: Simple login system to access the platform.

---

## Tech Stack

- **Frontend**: React, Tailwind CSS, React Router
- **Database**: MirageJS for mock API, Dexie.js for offline persistence
- **Version Control**: Git & GitHub

---

## Getting Started

### Prerequisites

- Node.js v18+ and npm installed

### Installation

1. Clone the repository:

```bash
git clone https://github.com/yourusername/talentflow.git
cd talentflow
```
2. Install dependencies
```bash
npm install
```
3. Open development server
```bash
npm run dev
```
# Test Credentials 
### UserName : palakhr
### Password: 1111

## Project Structure
```plaintext
src/
 ├─ api/                # API calls (jobs, candidates, assessments)
 ├─ components/         # React components (Navbar, Login, Jobs, Candidates, Assessments)
 ├─ pages/              # Pages routed via React Router
 ├─ db.js               # Dexie.js offline DB
 └─ App.jsx             # Main app entry
```
