# Teacher-InterStock

A comprehensive web application for teachers to manage student learning and engagement through stock market education and interactive chatrooms.

## Overview

This project consists of two main components:
- **Frontend**: Interactive React-based teacher dashboard
- **Backend**: Node.js/Express API server with MongoDB integration

## Features

### Teacher Dashboard
- User authentication and profile management
- Upload and manage study materials
- Create and upload quizzes
- Post announcements
- Monitor student performance and progress
- Create and moderate chatrooms
- Track student submissions
- Review performance metrics

### Backend Services
- User authentication and authorization
- Assignment and quiz management
- Chat functionality
- Database management with MongoDB
- RESTful API endpoints
- Machine Learning integration for recommendations

## Project Structure

```
Teacher-InterStock/
├── inter-stock-web/              # React Frontend
│   ├── src/
│   │   ├── components/           # Reusable React components
│   │   ├── pages/               # Page components
│   │   ├── context/             # React Context for state management
│   │   ├── routes/              # Route definitions
│   │   └── utils/               # Utility functions
│   └── package.json
│
└── interstock-backend/           # Node.js Backend
    ├── server.js                 # Main server file
    ├── package.json
    └── scripts/                  # Database scripts
```

## Prerequisites

- Node.js (v14+)
- npm or yarn
- MongoDB
- Python 3.7+ (for ML components)

## Installation

### Backend Setup
```bash
cd interstock-backend
npm install
npm start
```

### Frontend Setup
```bash
cd inter-stock-web
npm install
npm run dev
```

## Environment Variables

Create `.env` files in both `interstock-backend` and `inter-stock-web` directories with required configuration.

Refer to `test.env` files for example environment variables.

## Contributing

Contributions are welcome. Please ensure code follows the project conventions.

## License

This project is part of the InterStock educational platform.
