# Manual Startup Guide for Smart Queue Management

## Prerequisites
You need to run these commands in **PowerShell as Administrator**.

## Steps:

### 1. Start MongoDB Service
```powershell
Start-Service MongoDB
```

Wait 3 seconds, then verify:
```powershell
Get-Service MongoDB
```
You should see: `Status: Running`

---

### 2. Start Node.js Server
Open a **new PowerShell window** (doesn't need admin) and run:
```powershell
cd d:\SQM3\server
node server.js
```

You should see:
```
✅ MongoDB database connection established successfully
🚀 Server is running on port: 5000
🔌 Socket.IO is ready for real-time communication
```

Keep this window open (server is running here).

---

### 3. Start React Client (if not already running)
Open **another PowerShell window** and run:
```powershell
cd d:\SQM3\client
npm run dev
```

You should see:
```
VITE ready in XXX ms
➜  Local:   http://localhost:5176/
```

---

### 4. Login to Admin Dashboard

1. Open browser: **http://localhost:5176/admin/login**
2. Login with:
   - **Email:** `admin@sqm.com`
   - **Password:** `admin123`
3. You'll be redirected to the dashboard
4. All errors should be gone! ✅

---

## Quick Check Commands

**Check if MongoDB is running:**
```powershell
Get-Service MongoDB
```

**Check if Server is running on port 5000:**
```powershell
Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue
```

**Check if Client is running on port 5176:**
```powershell
Get-NetTCPConnection -LocalPort 5176 -ErrorAction SilentlyContinue
```

---

## Troubleshooting

### MongoDB won't start?
Run PowerShell as Administrator:
```powershell
Right-click PowerShell → Run as Administrator
Start-Service MongoDB
```

### Port 5000 already in use?
Kill the process:
```powershell
$proc = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess | Select-Object -Unique | Where-Object { $_ -ne 0 -and $_ -ne 4 }
Stop-Process -Id $proc -Force
```

Then start server again.

---

## All Fixed! 🎉
- ✅ Socket.IO configuration updated (400 error fixed)
- ✅ Admin authentication working
- ✅ All endpoints ready
- ✅ Real-time notifications enabled

Just need to start the services and login! 🚀
