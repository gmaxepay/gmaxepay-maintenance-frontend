# Setup Guide - GMaxePay Admin Panel

This guide will help you set up and run the GMaxePay admin panel with a mock API server for development.

## Quick Start

### Option 1: Run with Mock Server (Recommended for Development)

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start both frontend and mock API server**
   ```bash
   npm run dev:full
   ```

   This will start:
   - Mock API server on `http://localhost:8000`
   - Next.js frontend on `http://localhost:3000`

3. **Access the application**
   - Frontend: http://localhost:3000
   - Mock API: http://localhost:8000

### Option 2: Run Separately

1. **Start the mock API server**
   ```bash
   npm run mock-server
   ```

2. **In a new terminal, start the frontend**
   ```bash
   npm run dev
   ```

## Test Credentials

Use these credentials to log in to the application:

- **Email**: `admin@example.com`
- **Password**: `password`

## Mock API Endpoints

The mock server provides the following endpoints:

### Authentication
- `POST /api/v1/auth/login` - User login
- `GET /api/v1/auth/users/me` - Get current user profile
- `GET /api/v1/auth/users/:id` - Get user profile by ID
- `PUT /api/v1/auth/update-details` - Update user profile
- `PUT /api/v1/auth/update-details/:id` - Update user profile by ID
- `POST /api/v1/auth/refresh` - Refresh access token

### Notes Management
- `GET /api/v2/notes` - Get notes list

### API Management
- `GET /api/v4/api-management` - Get API management data

### Health Check
- `GET /health` - Server health check

## Troubleshooting

### Issue: "API server is not available" Error

**Solution**: Make sure the mock API server is running on port 8000.

1. Check if the server is running:
   ```bash
   curl http://localhost:8000/health
   ```

2. If not running, start it:
   ```bash
   npm run mock-server
   ```

### Issue: "500 Internal Server Error"

**Solution**: This usually means the API server is not running or not accessible.

1. Verify the API server is running on the correct port (8000)
2. Check the browser's Network tab to see the actual request URL
3. Ensure no firewall is blocking the connection

### Issue: "User not authenticated" Error

**Solution**: Make sure you're logged in with valid credentials.

1. Go to the login page
2. Use the test credentials: `admin@example.com` / `password`
3. Check the browser's localStorage for the `accessToken`

### Issue: CORS Errors

**Solution**: The mock server includes CORS middleware, but if you see CORS errors:

1. Make sure you're accessing the frontend on `http://localhost:3000`
2. Verify the API server is running on `http://localhost:8000`
3. Check that both servers are running simultaneously

## Development Workflow

1. **Start development environment**
   ```bash
   npm run dev:full
   ```

2. **Make changes to the frontend code**
   - Changes will be hot-reloaded automatically
   - The mock server will continue running

3. **Test authentication flow**
   - Login with test credentials
   - Navigate to different pages
   - Test profile updates

4. **Customize mock data**
   - Edit `mock-server.js` to modify user data
   - Add new endpoints as needed
   - Update response formats

## Production Setup

For production, you'll need to:

1. **Set up a real backend API server**
2. **Update environment variables**
   ```env
   NEXT_PUBLIC_API_BASE_URL=https://your-api-domain.com
   ```

3. **Configure authentication**
   - Set up proper JWT secret
   - Configure CORS for your domain
   - Set up SSL certificates

## File Structure

```
gmaxepay/
├── src/                    # Next.js frontend source
├── mock-server.js          # Mock API server
├── package.json           # Dependencies and scripts
├── SETUP_GUIDE.md        # This file
└── README.md             # Main documentation
```

## Support

If you encounter any issues:

1. Check this setup guide
2. Verify all dependencies are installed
3. Ensure both servers are running
4. Check the browser console for errors
5. Check the terminal for server logs

## Next Steps

Once you have the application running:

1. Explore the dashboard features
2. Test the authentication flow
3. Customize the UI components
4. Add your own API endpoints to the mock server
5. Integrate with your real backend API
