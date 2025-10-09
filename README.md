# Admin Panel - Maintenance App

A beautiful and modern admin panel built with Next.js, TypeScript, and Tailwind CSS. This application provides a comprehensive maintenance management system with authentication, notes management, API monitoring, and user profile management.

## Features

### 🔐 Authentication System
- **Login with Email/Password**: Secure authentication with validation
- **Two-Factor Authentication (2FA)**: Enhanced security with TOTP support
- **Password Reset**: Secure password reset flow with token validation
- **Protected Routes**: Automatic redirection based on authentication status
- **Token Management**: Automatic token refresh and secure storage

### 📝 Notes Management
- **Create & Edit Notes**: Rich note creation and editing interface
- **Search Functionality**: Real-time search across note titles, content, and tags
- **Filter Options**: Filter by public/private status
- **Tag System**: Organize notes with custom tags
- **Responsive Design**: Works seamlessly on desktop and mobile

### 🔧 API Management Panel
- **Endpoint Monitoring**: Real-time monitoring of API endpoints
- **Performance Metrics**: Track response times, request counts, and uptime
- **Status Indicators**: Visual status indicators for active/inactive/error states
- **Detailed Analytics**: Comprehensive API usage statistics
- **Security Settings**: Manage API keys, rate limiting, and CORS settings

### 👤 Profile Management
- **User Information**: Edit personal details, contact information
- **Security Settings**: Manage 2FA, password, and API keys
- **Preferences**: Configure timezone, language, and notification settings
- **Account Information**: View user ID, role, and company details

### 📊 Share History
- **File Sharing Tracking**: Monitor all shared files and documents
- **Access Analytics**: Track access counts and last accessed times
- **Permission Management**: View and manage sharing permissions
- **Status Tracking**: Monitor active, expired, and revoked shares

### 🎨 Beautiful UI/UX
- **Red Gradient Theme**: Modern red gradient color scheme
- **Responsive Design**: Mobile-first responsive design
- **Loading States**: Beautiful loading animations and skeletons
- **Toast Notifications**: User-friendly success/error notifications
- **Smooth Animations**: Smooth transitions and hover effects

## Technology Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **HTTP Client**: Axios
- **Notifications**: React Hot Toast
- **Authentication**: Custom JWT-based authentication
- **State Management**: React Hooks

## Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd gmaxepay
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   
   Update the environment variables:
   ```env
   NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
   NEXTAUTH_SECRET=your-secret-key-here
   NEXTAUTH_URL=http://localhost:3001
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3001](http://localhost:3001)

## API Integration

The application is designed to work with a REST API. Update the `NEXT_PUBLIC_API_BASE_URL` in your environment variables to point to your API server.

### Authentication Endpoints
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/reset-password` - Password reset
- `POST /api/v1/auth/verify-2fa` - 2FA verification
- `POST /api/v1/auth/refresh` - Token refresh
- `POST /api/v1/auth/admin/user/verify-otp` - OTP verification

### Expected API Responses

#### Login Response
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "requiresPasswordReset": true,
    "requires2FA": true,
    "requiresSetup2FA": true,
    "accessToken": "jwt-token",
    "refreshToken": "refresh-token",
    "user": {
      "userId": "3",
      "email": "user@example.com",
      "userRole": "1",
      "companyId": "1"
    }
  }
}
```

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── dashboard/         # Protected dashboard pages
│   ├── login/            # Authentication pages
│   ├── layout.tsx        # Root layout
│   └── page.tsx          # Home page (redirects)
├── components/           # Reusable components
│   ├── auth/            # Authentication components
│   ├── layout/          # Layout components
│   └── ui/              # UI components
└── lib/                 # Utility libraries
    ├── api.ts          # API client configuration
    ├── auth.ts         # Authentication service
    └── utils.ts        # Utility functions
```

## Authentication Flow

1. **Login**: User enters email/password
2. **Password Reset Check**: If `requiresPasswordReset` is true, redirect to reset page
3. **2FA Check**: If `requires2FA` is true, redirect to 2FA verification
4. **Setup 2FA**: If `requiresSetup2FA` is true, redirect to 2FA setup
5. **Dashboard Access**: On successful authentication, redirect to dashboard

## Security Features

- **JWT Token Management**: Secure token storage and automatic refresh
- **Protected Routes**: All dashboard pages require authentication
- **2FA Support**: Two-factor authentication for enhanced security
- **Password Reset**: Secure password reset with token validation
- **API Security**: Request/response interceptors for token management

## Customization

### Styling
The application uses Tailwind CSS with a custom red gradient theme. You can customize the colors by modifying:
- `tailwind.config.js` - Tailwind configuration
- `src/app/globals.css` - Global styles and custom CSS

### API Integration
Update the API endpoints in `src/lib/api.ts` and `src/lib/auth.ts` to match your backend API.

## Deployment

### Build for Production
```bash
npm run build
```

### Start Production Server
```bash
npm start
```

### Environment Variables for Production
Make sure to set the following environment variables in your production environment:
- `NEXT_PUBLIC_API_BASE_URL` - Your production API URL
- `NEXTAUTH_SECRET` - A secure random string
- `NEXTAUTH_URL` - Your production domain

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please contact the development team or create an issue in the repository.