# MongoDB Atlas Setup Guide (Cloud Database - FREE)

This guide will help you set up a **FREE** MongoDB Atlas cloud database for the Smart Queue Token Management System.

---

## ⏱️ Time Required: 5-10 minutes

---

## Step 1: Create MongoDB Atlas Account

1. **Go to MongoDB Atlas**: https://www.mongodb.com/cloud/atlas/register

2. **Sign Up** using one of these methods:
   - Google account (fastest)
   - Email address
   - GitHub account

3. **Complete the welcome questionnaire** (optional):
   - Select "I'm learning MongoDB"
   - Choose JavaScript/Node.js
   - Click "Finish"

---

## Step 2: Create a FREE Cluster

1. **Choose deployment option**: Select **"M0 FREE"** (Forever Free Tier)
   - 512 MB storage
   - Shared RAM
   - Perfect for development and testing

2. **Select Cloud Provider & Region**:
   - Provider: AWS, Google Cloud, or Azure (any works)
   - Region: Choose the closest to your location for better performance
   - Example: `us-east-1` (Virginia) or `eu-west-1` (Ireland)

3. **Cluster Name**: Keep default or rename to `SmartQueueCluster`

4. **Click**: "Create Deployment" or "Create Cluster"

5. **Wait**: Cluster creation takes 1-3 minutes ⏳

---

## Step 3: Create Database User

A security dialog will appear:

1. **Username**: Enter a username (e.g., `sqmadmin`)
   
2. **Password**: 
   - Click "Autogenerate Secure Password" (recommended)
   - **⚠️ IMPORTANT**: Copy the password immediately!
   - Or create your own strong password
   

3. **Save Credentials**: Write them down:
   ```
   Username: sqmadmin
   Password: I4ysg8hi8Un8JL8R
   ```

4. **Click**: "Create Database User"

---

## Step 4: Configure Network Access

1. **Add IP Address**:
   - Click "Add My Current IP Address" 
   - **OR** for development, allow access from anywhere:
     - Click "Add IP Address"
     - Enter: `0.0.0.0/0` (allows all IPs)
     - Description: `Allow all (development only)`
     - ⚠️ **Note**: For production, restrict to specific IPs

2. **Click**: "Add Entry" then "Finish and Close"

---

## Step 5: Get Connection String

1. **Navigate to Database**:
   - Click "Database" in the left sidebar
   - Your cluster should be ready (green checkmark)

2. **Click "Connect"** on your cluster

3. **Choose connection method**:
   - Click "Connect your application"
   - Driver: **Node.js**
   - Version: **5.5 or later**

4. **Copy the connection string**:
   ```
   mongodb+srv://sqmadmin:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

5. **⚠️ IMPORTANT**: Replace `<password>` with your actual password
   - Remove the `< >` brackets
   - Example: If password is `Abc123!`, the string becomes:
     ```
     mongodb+srv://sqmadmin:Abc123!@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
     ```

---

## Step 6: Update Your Project Configuration

1. **Open** the file: `D:\SQM3\server\.env`

2. **Find this line**:
   ```
   MONGO_URI=mongodb://localhost:27017/smart-queue-management
   ```

3. **Replace it with** your MongoDB Atlas connection string:
   ```
   MONGO_URI=mongodb+srv://sqmadmin:YourPassword@cluster0.xxxxx.mongodb.net/smart-queue-management?retryWrites=true&w=majority
   ```
   
   **Note**: Add `/smart-queue-management` before the `?` to specify the database name

4. **Save the file** (Ctrl + S)

---

## Step 7: Test the Connection

1. **Open PowerShell** in your project directory (`D:\SQM3`)

2. **Run the application**:
   ```powershell
   .\start.ps1
   ```
   
   Or:
   ```powershell
   npm run dev
   ```

3. **Look for this message** in the terminal:
   ```
   ✅ MongoDB database connection established successfully
   ✅ Server is running on port: 5000
   ```

4. **If you see the success message**, MongoDB Atlas is connected! 🎉

---

## Example Configuration

Here's what your `server/.env` file should look like:

```env
PORT=5000
MONGO_URI=mongodb+srv://sqmadmin:MySecurePass123@cluster0.abc12.mongodb.net/smart-queue-management?retryWrites=true&w=majority
JWT_SECRET=SmartQueue2025SecretKeyChangeThisInProduction!@#
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone_number
GOOGLE_MAPS_API_KEY=your_google_maps_api_key
GOOGLE_TRANSLATE_API_KEY=your_google_translate_api_key
```

---

## ✅ Verification Checklist

- [ ] MongoDB Atlas account created
- [ ] Free M0 cluster created
- [ ] Database user created with password saved
- [ ] IP address whitelisted (0.0.0.0/0 for development)
- [ ] Connection string copied
- [ ] Password replaced in connection string
- [ ] Database name added to connection string
- [ ] `server/.env` file updated
- [ ] Application started successfully
- [ ] "MongoDB connection established" message appears

---

## 🎯 View Your Database

To see your data in MongoDB Atlas:

1. Go to https://cloud.mongodb.com/
2. Click "Database" → "Browse Collections"
3. Select your database: `smart-queue-management`
4. You'll see collections after creating users/appointments:
   - `admins`
   - `doctors`
   - `patients`
   - `appointments`

---

## 🔒 Security Best Practices

### For Development:
- ✅ Use auto-generated passwords
- ✅ Allow all IPs (0.0.0.0/0) for easy testing
- ✅ Keep credentials in `.env` file

### For Production:
- ⚠️ Restrict IP addresses to your server's IP only
- ⚠️ Use strong passwords
- ⚠️ Enable MFA on MongoDB Atlas account
- ⚠️ Never commit `.env` file to GitHub
- ⚠️ Rotate credentials regularly

---

## 🆘 Troubleshooting

### "Authentication failed"
- **Problem**: Wrong username or password
- **Solution**: Check `MONGO_URI` in `.env`, ensure password is correct (no < > brackets)

### "Could not connect to any servers"
- **Problem**: IP not whitelisted
- **Solution**: Add `0.0.0.0/0` to IP Access List in Atlas

### "MongooseServerSelectionError"
- **Problem**: Connection string format incorrect
- **Solution**: Ensure format is: `mongodb+srv://username:password@cluster.mongodb.net/database-name`

### Connection string has special characters
- **Problem**: Password contains special characters like `@`, `#`, etc.
- **Solution**: URL-encode the password
  - Example: If password is `p@ss!`, use `p%40ss%21`
  - Or generate a new simpler password

---

## 💡 Tips

- **Free Tier Limits**:
  - 512 MB storage (plenty for development)
  - Can pause after inactivity (auto-resumes on connection)
  - No credit card required

- **Backup**: 
  - MongoDB Atlas automatically backs up your data
  - You can restore from snapshots

- **Monitoring**:
  - View real-time metrics in Atlas dashboard
  - Monitor connections, operations, and storage

---

## 🎉 Success!

Once connected, you can:
1. Start creating accounts (Admin, Doctor, Patient)
2. Book appointments
3. All data is stored in MongoDB Atlas cloud
4. Access your data from anywhere

---

## 📞 Need Help?

- MongoDB Atlas Docs: https://docs.atlas.mongodb.com/
- MongoDB University: https://university.mongodb.com/ (free courses)
- Support: Create ticket in MongoDB Atlas dashboard

---

**Your cloud database is ready! Start the application and begin testing! 🚀**
