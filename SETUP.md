# Quick Start Guide

## Installation Steps

### 1. Install Dependencies

Open terminal in the project root directory and run:

```powershell
# Install root dependencies
npm install

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Setup MongoDB

**Option A: Local MongoDB**
- Install MongoDB from https://www.mongodb.com/try/download/community
- Start MongoDB service:
  ```powershell
  mongod
  ```

**Option B: MongoDB Atlas (Cloud)**
- Create a free account at https://www.mongodb.com/cloud/atlas
- Create a cluster and get your connection string
- Update `MONGO_URI` in `server/.env`

### 3. Configure Environment Variables

The `.env` file is already created in the `server` directory with default values.

**Required Updates:**
- `JWT_SECRET`: Change to a strong random string
- `MONGO_URI`: Update if using MongoDB Atlas

**Optional (for full features):**
- Get Twilio credentials from https://www.twilio.com
- Get Google Maps API key from https://developers.google.com/maps
- Get Google Translate API key from https://cloud.google.com/translate

### 4. Run the Application

From the root directory:

```powershell
# Run both client and server
npm run dev
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

### 5. Test the Application

1. Open http://localhost:3000
2. Choose a role (Admin/Doctor/Patient)
3. Click "Sign Up" to create an account
4. Login with your credentials
5. Explore the dashboard

## Default Test Accounts

You can create test accounts using the signup pages, or use these sample credentials after setting them up:

### Admin
- Email: admin@hospital.com
- Password: admin123
- Hospital Code: HOSP001

### Doctor
- Email: doctor@hospital.com
- Name: Dr. John Smith
- Specialization: Cardiology

### Patient
- Email: patient@example.com
- Phone: 1234567890

## Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running
- Check if `MONGO_URI` in `.env` is correct
- For MongoDB Atlas, ensure your IP is whitelisted

### Port Already in Use
- Change the PORT in `server/.env`
- Update proxy in `client/vite.config.js`

### Module Not Found
- Run `npm install` in root, server, and client directories
- Delete `node_modules` and `package-lock.json`, then reinstall

## Project Structure

```
SQM3/
├── client/          # React frontend (Port 3000)
├── server/          # Express backend (Port 5000)
├── package.json     # Root package file
└── README.md        # Documentation
```

## Available Scripts

### Root Directory
- `npm run dev` - Run both client and server
- `npm run server` - Run server only
- `npm run client` - Run client only
- `npm run install-all` - Install all dependencies

### Server Directory
- `npm start` - Start server (production)
- `npm run dev` - Start server with nodemon (development)

### Client Directory
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## Next Steps

1. Customize the hospital code validation logic
2. Integrate Twilio for SMS notifications
3. Add Google Maps for location tracking
4. Implement real-time updates with WebSockets
5. Add data visualization and analytics
6. Export reports functionality
7. Deploy to production (Heroku, AWS, or Azure)

## Support

For issues or questions:
1. Check the main README.md
2. Review API documentation
3. Contact the development team
