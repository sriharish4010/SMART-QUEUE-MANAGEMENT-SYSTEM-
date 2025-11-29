# Deployment Guide

## Production Deployment

### Prerequisites
- Node.js installed on production server
- MongoDB (local or cloud)
- Domain name (optional)

## Deployment Options

### Option 1: Deploy to Render (Free)

#### Backend Deployment

1. Create a Render account at https://render.com
2. Create a new Web Service
3. Connect your GitHub repository
4. Configure:
   - **Build Command**: `cd server && npm install`
   - **Start Command**: `cd server && npm start`
   - **Environment Variables**: Add all from `server/.env`

#### Frontend Deployment

1. Create a new Static Site on Render
2. Configure:
   - **Build Command**: `cd client && npm install && npm run build`
   - **Publish Directory**: `client/dist`
   - **Environment Variable**: `VITE_API_URL=<your-backend-url>`

### Option 2: Deploy to Heroku

#### Backend

```bash
# Login to Heroku
heroku login

# Create app
heroku create sqm-backend

# Add MongoDB
heroku addons:create mongolab:sandbox

# Set environment variables
heroku config:set JWT_SECRET=your_secret
heroku config:set TWILIO_ACCOUNT_SID=your_sid
# ... add all other env vars

# Deploy
git subtree push --prefix server heroku main
```

#### Frontend

```bash
# Create app
heroku create sqm-frontend

# Set build pack
heroku buildpacks:set mars/create-react-app

# Set API URL
heroku config:set VITE_API_URL=https://sqm-backend.herokuapp.com/api

# Deploy
git subtree push --prefix client heroku main
```

### Option 3: Deploy to AWS

1. **Backend (EC2 or Elastic Beanstalk)**
   - Create EC2 instance
   - Install Node.js and MongoDB
   - Clone repository
   - Set up PM2 for process management
   - Configure nginx as reverse proxy

2. **Frontend (S3 + CloudFront)**
   - Build frontend: `npm run build`
   - Upload `dist` folder to S3
   - Configure CloudFront for CDN
   - Set up custom domain

### Option 4: Deploy to Azure

1. **Backend (Azure App Service)**
   - Create App Service
   - Deploy from GitHub
   - Add Application Settings (env variables)

2. **Frontend (Azure Static Web Apps)**
   - Create Static Web App
   - Connect GitHub repository
   - Configure build settings

## Environment Setup

### Production Environment Variables

**Backend (.env):**
```env
NODE_ENV=production
PORT=5000
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/database
JWT_SECRET=super_secure_random_string_here
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+1234567890
GOOGLE_MAPS_API_KEY=AIzaXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
GOOGLE_TRANSLATE_API_KEY=AIzaXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

**Frontend (.env.production):**
```env
VITE_API_URL=https://your-backend-domain.com/api
```

## Database Setup

### MongoDB Atlas (Recommended for Production)

1. Create account at https://www.mongodb.com/cloud/atlas
2. Create a cluster (Free tier available)
3. Create database user
4. Whitelist IP addresses (0.0.0.0/0 for all or specific IPs)
5. Get connection string
6. Update MONGO_URI in environment variables

## Security Checklist

- [ ] Change JWT_SECRET to a strong random string
- [ ] Use HTTPS for all communications
- [ ] Enable CORS only for trusted domains
- [ ] Implement rate limiting
- [ ] Add input validation and sanitization
- [ ] Enable MongoDB authentication
- [ ] Use environment variables for all secrets
- [ ] Implement proper error handling (no stack traces in production)
- [ ] Add logging and monitoring
- [ ] Regular security updates

## Performance Optimization

### Backend
- Enable compression middleware
- Implement caching (Redis)
- Use connection pooling for MongoDB
- Add API rate limiting
- Optimize database queries with indexes

### Frontend
- Enable code splitting
- Optimize images
- Use lazy loading for components
- Implement service workers for PWA
- Enable gzip compression

## Monitoring & Logging

### Recommended Tools
- **Logging**: Winston, Morgan
- **Monitoring**: New Relic, DataDog
- **Error Tracking**: Sentry
- **Performance**: Google Analytics, Hotjar

## Backup Strategy

1. **Database Backups**
   - Enable automatic backups on MongoDB Atlas
   - Schedule daily backups
   - Store backups in multiple locations

2. **Code Repository**
   - Use Git version control
   - Regular commits and pushes
   - Tag releases

## Scaling Considerations

### Horizontal Scaling
- Deploy multiple backend instances
- Use load balancer (nginx, AWS ELB)
- Implement session storage (Redis)

### Vertical Scaling
- Increase server resources
- Optimize code and queries
- Add caching layers

## Post-Deployment

1. Test all user flows
2. Monitor error logs
3. Set up alerts for downtime
4. Configure automated backups
5. Document API for team
6. Create user documentation
7. Set up CI/CD pipeline (GitHub Actions, Jenkins)

## Rollback Plan

If deployment fails:
1. Revert to previous Git commit
2. Restore database from backup
3. Update DNS if needed
4. Notify users of maintenance

## Maintenance

### Regular Tasks
- Update dependencies monthly
- Review and rotate API keys quarterly
- Database cleanup and optimization
- Security audits
- Performance monitoring
- User feedback review

## Support

For deployment issues:
1. Check deployment logs
2. Verify environment variables
3. Test database connectivity
4. Check CORS configuration
5. Review firewall rules

---

**Note**: Always test deployments in a staging environment before pushing to production.
