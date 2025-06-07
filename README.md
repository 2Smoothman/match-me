# MatchMe - Full-Stack Dating/Networking Application

A comprehensive match-making platform built with Spring Boot backend and React frontend, featuring user profiles, intelligent recommendations, real-time chat, and connection management.

## Features

### Core Functionality

- **User Authentication**: Secure registration and login with JWT tokens
- **Profile Management**: Complete user profiles with biographical data
- **Intelligent Recommendations**: Algorithm-based matching using 5+ data points
- **Connection System**: Send, accept, dismiss connection requests
- **Real-time Chat**: WebSocket-based messaging between connected users
- **Location-based Matching**: GPS coordinate and proximity-based recommendations

### Technical Features

- **RESTful API**: Clean, unopinionated endpoints as specified
- **Security**: BCrypt password hashing, JWT authentication
- **Responsive Design**: Mobile and desktop optimized UI
- **Real-time Updates**: WebSocket integration for chat and notifications
- **Database**: PostgreSQL with JPA/Hibernate

## Tech Stack

### Backend

- **Java 21** with **Spring Boot 3.5.0**
- **Spring Security** for authentication
- **Spring Data JPA** with **PostgreSQL**
- **JWT** for session management
- **WebSockets** for real-time features
- **Maven** for dependency management

### Frontend

- **React 19** with **TypeScript**
- **React Router** for navigation
- **Axios** for API communication
- **CSS3** with responsive design
- **Vite** for development and building

## Prerequisites

- **Java 21** or higher
- **Node.js 18** or higher
- **PostgreSQL 12** or higher
- **Maven 3.6** or higher

## Setup Instructions

### 1. Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE matchme;
CREATE USER postgres WITH PASSWORD 'password';
GRANT ALL PRIVILEGES ON DATABASE matchme TO postgres;
```

### 2. Backend Setup

```bash
cd server
./mvnw spring-boot:run
```

The backend will start on `http://localhost:8080`

### 3. Frontend Setup

```bash
cd client
npm install
npm run dev
```

The frontend will start on `http://localhost:5173`

### 4. Seed Sample Data

To populate the database with 100 sample users for testing:

```bash
curl -X POST "http://localhost:8080/api/admin/seed-users?count=100"
```

## API Endpoints

### Authentication

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/health` - Health check

### User Management

- `GET /api/users/{id}` - Get user basic info
- `GET /api/users/{id}/profile` - Get user profile
- `GET /api/users/{id}/bio` - Get user biographical data
- `GET /api/me` - Get current user info
- `GET /api/me/profile` - Get current user profile
- `GET /api/me/bio` - Get current user bio
- `PUT /api/me/profile` - Update profile

### Recommendations

- `GET /api/recommendations` - Get up to 10 recommendations (IDs only)
- `POST /api/recommendations/{userId}/dismiss` - Dismiss a recommendation

### Connections

- `GET /api/connections` - Get connected user IDs
- `POST /api/connections/request/{userId}` - Request connection
- `POST /api/connections/{connectionId}/accept` - Accept connection
- `POST /api/connections/{connectionId}/dismiss` - Dismiss connection
- `DELETE /api/connections/{userId}` - Disconnect from user
- `GET /api/connections/requests` - Get pending requests

## Matching Algorithm

The recommendation system uses a weighted scoring algorithm based on:

1. **Age Compatibility** (20% weight) - Decreasing score with age difference
2. **Interests Similarity** (25% weight) - Text similarity using Jaccard index
3. **Hobbies Similarity** (20% weight) - Common hobby matching
4. **Music Preferences** (15% weight) - Musical taste alignment
5. **Food Preferences** (10% weight) - Culinary preference matching
6. **Lifestyle Compatibility** (10% weight) - Lifestyle similarity

**Minimum Match Threshold**: 60% compatibility score required for recommendations.

## Project Structure

```
match-me/
├── server/                 # Spring Boot backend
│   ├── src/main/java/
│   │   └── com/matchme/server/
│   │       ├── entity/     # JPA entities
│   │       ├── repository/ # Data repositories
│   │       ├── service/    # Business logic
│   │       ├── controller/ # REST controllers
│   │       ├── dto/        # Data transfer objects
│   │       ├── config/     # Configuration classes
│   │       ├── security/   # Security components
│   │       └── util/       # Utility classes
│   └── src/main/resources/
│       └── application.yml # Configuration
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── contexts/       # React contexts
│   │   └── App.tsx         # Main app component
│   └── package.json
└── README.md
```

## Usage

1. **Register**: Create a new account with email and password
2. **Complete Profile**: Fill in all required profile information
3. **Get Recommendations**: View potential matches based on your profile
4. **Connect**: Send connection requests to interesting profiles
5. **Chat**: Message with accepted connections
6. **Manage**: Accept/dismiss requests, disconnect users

## Development

### Running Tests

```bash
# Backend tests
cd server && ./mvnw test

# Frontend tests
cd client && npm test
```

### Building for Production

```bash
# Backend
cd server && ./mvnw clean package

# Frontend
cd client && npm run build
```

## Configuration

### Backend Configuration (`server/src/main/resources/application.yml`)

- Database connection settings
- JWT secret and expiration
- CORS configuration
- File upload limits

### Frontend Configuration

- API base URL in `AuthContext.tsx`
- Development server port in `vite.config.ts`

## Security Features

- **Password Hashing**: BCrypt with salt
- **JWT Authentication**: Secure token-based sessions
- **CORS Protection**: Configured for frontend domain
- **Input Validation**: Server-side validation for all inputs
- **Private Data Protection**: Email addresses hidden from other users

## Future Enhancements

- [ ] Real-time typing indicators
- [ ] Online/offline status indicators
- [ ] File upload for profile pictures
- [ ] Advanced location services with GPS
- [ ] Push notifications
- [ ] Mobile app development
- [ ] Advanced matching preferences
- [ ] Video chat integration

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
