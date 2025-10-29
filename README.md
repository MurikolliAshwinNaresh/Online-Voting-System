# Voting Platform Authentication System

A secure, production-ready authentication system for an online voting platform built with Node.js, Express, and MongoDB. Features include user registration, JWT-based authentication, two-factor authentication (2FA) with OTP emails, and comprehensive security measures.

## Features

### Core Authentication
- **User Registration** with email verification
- **Secure Login** with JWT tokens
- **Two-Factor Authentication (2FA)** via email OTP
- **Password Security** with bcrypt hashing (12 salt rounds)
- **Account Lockout** protection against brute force attacks

### Security Features
- **Rate Limiting** for all sensitive endpoints
- **Input Validation** and sanitization
- **CORS** protection
- **Helmet** security headers
- **JWT Token** management with refresh tokens
- **TTL Expiration** for OTPs in MongoDB

### Email Integration
- **OTP Email Delivery** with professional templates
- **Multiple OTP Types**: registration, login, password reset
- **Email Templates** with security warnings
- **SMTP Configuration** for various providers

## API Endpoints

### Public Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe"
}
```

#### Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

#### Request OTP
```http
POST /api/auth/request-otp
Content-Type: application/json

{
  "email": "user@example.com",
  "type": "login"
}
```

#### Verify OTP
```http
POST /api/auth/verify-otp
Content-Type: application/json

{
  "email": "user@example.com",
  "otp": "123456",
  "type": "login"
}
```

### Protected Endpoints

#### Get User Profile
```http
GET /api/auth/profile
Authorization: Bearer <jwt_token>
```

#### Logout
```http
POST /api/auth/logout
Authorization: Bearer <jwt_token>
```

## Environment Configuration

Create a `.env` file in the root directory:

```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/voting_platform
JWT_SECRET=your_super_secure_jwt_secret_key_here
JWT_EXPIRE=24h
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
EMAIL_FROM=noreply@votingplatform.com
OTP_EXPIRE_MINUTES=10
BCRYPT_SALT_ROUNDS=12
```

## Installation and Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment**
   - Copy `.env.example` to `.env`
   - Update environment variables

3. **Start MongoDB**
   ```bash
   # Using MongoDB locally
   mongod
   
   # Or using Docker
   docker run -d -p 27017:27017 --name mongodb mongo:latest
   ```

4. **Run the Application**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

## Email Configuration

### Gmail Setup
1. Enable 2-Step Verification in your Google Account
2. Generate an App Password:
   - Go to Google Account settings
   - Security > App passwords
   - Select "Mail" and generate password
3. Use the app password in `EMAIL_PASS`

### Other SMTP Providers
Update the following variables for other providers:
- `EMAIL_HOST`: SMTP server hostname
- `EMAIL_PORT`: SMTP server port
- `EMAIL_USER`: SMTP username
- `EMAIL_PASS`: SMTP password

## Security Features

### Rate Limiting
- **Registration**: 3 attempts per hour per IP
- **Login**: 5 attempts per 15 minutes per IP
- **OTP Requests**: 3 requests per 15 minutes per IP

### Account Protection
- **Login Attempts**: Account locks after 5 failed attempts for 2 hours
- **Password Requirements**: Minimum 8 characters with uppercase, lowercase, number, and special character
- **OTP Security**: 6-digit codes with 10-minute expiration and 3 attempt limit

### Data Protection
- **Password Hashing**: bcrypt with 12 salt rounds
- **JWT Tokens**: Secure signing with expiration
- **TTL Collections**: Automatic cleanup of expired OTPs
- **Input Sanitization**: Validation and sanitization of all inputs

## Database Schema

### User Collection
```javascript
{
  email: String (unique, required),
  password: String (hashed, required),
  firstName: String (required),
  lastName: String (required),
  isVerified: Boolean (default: false),
  twoFactorEnabled: Boolean (default: true),
  role: String (enum: ['voter', 'admin'], default: 'voter'),
  loginAttempts: Number (default: 0),
  lockUntil: Date,
  lastLogin: Date,
  ipAddress: String,
  userAgent: String,
  createdAt: Date,
  updatedAt: Date
}
```

### OTP Collection
```javascript
{
  email: String (required),
  otp: String (6 digits, required),
  type: String (enum: ['login', 'registration', 'password_reset']),
  verified: Boolean (default: false),
  attempts: Number (default: 0, max: 3),
  ipAddress: String,
  userAgent: String,
  expiresAt: Date (TTL index),
  createdAt: Date,
  updatedAt: Date
}
```

## Error Handling

The system provides comprehensive error handling with:
- **Validation Errors**: Detailed field-level validation messages
- **Authentication Errors**: Clear auth failure messages
- **Rate Limiting**: Informative rate limit messages
- **Database Errors**: Safe error messages without exposing internal details
- **Email Errors**: Graceful handling of email delivery failures

## Testing the System

### 1. Register a New User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123!",
    "firstName": "Test",
    "lastName": "User"
  }'
```

### 2. Verify Email
Check your email for the OTP and verify:
```bash
curl -X POST http://localhost:3000/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "otp": "123456",
    "type": "registration"
  }'
```

### 3. Login with 2FA
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123!"
  }'
```

### 4. Verify Login OTP
```bash
curl -X POST http://localhost:3000/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "otp": "123456",
    "type": "login"
  }'
```

## Production Considerations

1. **Environment Variables**: Use secure, random values for all secrets
2. **HTTPS**: Always use HTTPS in production
3. **Rate Limiting**: Adjust limits based on your requirements
4. **Email Service**: Use a reliable email service provider
5. **Database**: Use MongoDB Atlas or a managed MongoDB service
6. **Monitoring**: Implement logging and monitoring
7. **Backup**: Regular database backups
8. **Security Audits**: Regular security reviews and updates

## License

This project is licensed under the MIT License - see the LICENSE file for details.