# 💧 AquaNova – Water Loss Reporting & Response System

**Turning community water-loss reports into trackable repairs.**

AquaNova is a civic technology platform designed to help communities report water leakage and water-loss issues while enabling service teams to track, prioritize, assign, and resolve reported problems transparently.

---

## 🌍 Project Overview

Water leakage and wastage can remain unresolved due to delayed reporting, poor communication, duplicate complaints, and a lack of tracking.

AquaNova aims to bridge this gap through a centralized platform connecting citizens, service coordinators, and field technicians.

Citizens can report water-related issues, coordinators can manage and assign complaints, and technicians can update repair progress with supporting evidence.

## 🎯 Objectives

- Provide an easy platform for citizens to report water-loss issues.
- Capture issue locations and supporting photographs.
- Identify and manage duplicate reports.
- Prioritize issues based on severity and other relevant factors.
- Assign technicians and track repair progress.
- Improve transparency and accountability.
- Support sustainable water management.

## 👥 User Roles

| Role | Responsibilities |
|---|---|
| Citizen | Submit reports and track issue status |
| Service Coordinator | Review, prioritize, and assign issues |
| Field Technician | Inspect issues and update repair progress |

## ✨ Key Features

- User registration and authentication
- Water-loss issue reporting
- Location-based issue details
- Photo evidence uploads
- Issue tracking and status updates
- Duplicate report management
- Priority-based issue handling
- Technician assignment
- Repair verification and feedback
- Service-performance dashboard

## 🛠️ Technology Stack

**Frontend**
- React.js
- JavaScript
- HTML5
- CSS3
- Axios
- React Router

**Backend**
- Java
- Spring Boot
- Spring Data JPA
- Spring Security
- REST APIs

**Database**
- MySQL

**Development Tools**
- Visual Studio Code
- Spring Tool Suite (STS)
- Git and GitHub
- Postman

## 🏗️ System Architecture

```text
          CITIZEN / COORDINATOR / TECHNICIAN
                         |
                         v
                 REACT FRONTEND
                         |
                    REST APIs
                         |
                         v
                  SPRING BOOT
                         |
              BUSINESS LOGIC & SECURITY
                         |
                         v
                     MYSQL
```

## 📂 Project Structure

```text
AquaNova/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   ├── package.json
│   └── README.md
│
├── backend/
│   ├── src/
│   ├── pom.xml
│   └── README.md
│
├── database/
│   └── schema.sql
│
├── documentation/
│   └── AquaNova_Project_Report.pdf
│
└── README.md
```

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/kommakavya22-netizen/AquaNova.git
cd AquaNova
```

### 2. Run the Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the local development URL displayed in the terminal (usually `http://localhost:5173`).

### 3. Run the Backend

After the Spring Boot backend is added:

- Configure the MySQL database.
- Update database credentials in the local application configuration.
- Run the Spring Boot application from STS or Maven.

## 🔄 Application Workflow

1. Citizen submits a water-loss report.
2. System validates and stores the report.
3. Coordinator reviews and prioritizes the issue.
4. Coordinator assigns a field technician.
5. Technician inspects and performs the repair.
6. Technician submits repair notes and evidence.
7. Issue completion is verified.
8. Citizen can provide feedback.

## 🌱 Sustainable Development Goals

AquaNova supports:

- **SDG 6:** Clean Water and Sanitation
- **SDG 11:** Sustainable Cities and Communities
- **SDG 16:** Peace, Justice and Strong Institutions

## 👩‍💻 Project Team

- K. Manaswini
- K. Siva Kavya
- K. Divya
- K. Jaswanthi

## 🔮 Future Enhancements

- Map-based issue visualization
- Improved duplicate detection
- Smart issue-priority scoring
- Automated notifications
- Advanced analytics and reporting
- Integration with water-monitoring sensors

## 📌 Project Status

**Development in Progress**

AquaNova is being developed as a collaborative project. Features and integrations will be updated as implementation progresses.

## 📄 License

This project is developed for educational and demonstration purposes.
