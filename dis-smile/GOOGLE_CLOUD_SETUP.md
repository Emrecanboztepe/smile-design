# Google Cloud Console Setup Guide

This guide walks you through setting up Google Cloud services required for the Dentalux SaaS platform.

## Prerequisites

- Google Cloud Platform account
- Billing enabled on your GCP project
- Basic understanding of Google Cloud Console

## Required Services

The Dentalux platform requires the following Google Cloud services:

1. **Google OAuth 2.0** - For user authentication
2. **Google Gemini AI API** - For smile analysis (optional but recommended)

---

## 1. Create a Google Cloud Project

### Step 1: Access Google Cloud Console
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Sign in with your Google account

### Step 2: Create New Project
1. Click on the project dropdown at the top of the page
2. Click "New Project"
3. Enter project details:
   - **Project name**: `dentalux-saas` (or your preferred name)
   - **Organization**: Select your organization (if applicable)
   - **Location**: Choose appropriate location
4. Click "Create"

### Step 3: Select Your Project
1. Once created, select your new project from the project dropdown
2. Note your **Project ID** - you'll need this later

---

## 2. Enable Required APIs

### Step 1: Navigate to APIs & Services
1. In the Google Cloud Console, go to "APIs & Services" > "Library"
2. Search for and enable the following APIs:

### Step 2: Enable Google+ API (for OAuth)
1. Search for "Google+ API"
2. Click on it and press "Enable"
3. Wait for the API to be enabled

### Step 3: Enable Gemini AI API (Optional)
1. Search for "Generative Language API" or "Gemini API"
2. Click on it and press "Enable"
3. Wait for the API to be enabled

---

## 3. Configure OAuth 2.0 Credentials

### Step 1: Create OAuth Consent Screen
1. Go to "APIs & Services" > "OAuth consent screen"
2. Choose "External" user type (unless you have Google Workspace)
3. Click "Create"

### Step 2: Fill OAuth Consent Screen Details
**App Information:**
- **App name**: `Dentalux Smile Makeover`
- **User support email**: Your email address
- **App logo**: Upload your app logo (optional)

**App domain:**
- **Application home page**: `http://localhost:3000` (for development)
- **Application privacy policy link**: Your privacy policy URL
- **Application terms of service link**: Your terms of service URL

**Developer contact information:**
- **Email addresses**: Your email address

3. Click "Save and Continue"

### Step 3: Configure Scopes
1. Click "Add or Remove Scopes"
2. Add the following scopes:
   - `../auth/userinfo.email`
   - `../auth/userinfo.profile`
   - `openid`
3. Click "Update" then "Save and Continue"

### Step 4: Add Test Users (Development)
1. Add your email and any test user emails
2. Click "Save and Continue"

### Step 5: Review and Submit
1. Review your configuration
2. Click "Back to Dashboard"

### Step 6: Create OAuth 2.0 Client ID
1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth 2.0 Client ID"
3. Choose "Web application"
4. Configure the client:

**Name**: `Dentalux Web Client`

**Authorized JavaScript origins:**
```
http://localhost:3000
https://yourdomain.com  # Add your production domain
```

**Authorized redirect URIs:**
```
http://localhost:3000/api/auth/callback/google
https://yourdomain.com/api/auth/callback/google  # Add your production domain
```

5. Click "Create"

### Step 7: Save Credentials
1. Copy the **Client ID** and **Client Secret**
2. Store them securely - you'll need them for environment variables

---

## 4. Create Gemini AI API Key

### Step 1: Navigate to API Keys
1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "API Key"

### Step 2: Configure API Key
1. Copy the generated API key
2. Click "Restrict Key" (recommended)
3. Under "API restrictions", select "Restrict key"
4. Choose "Generative Language API" from the list
5. Click "Save"

### Step 3: Store API Key Securely
- Copy the API key and store it securely
- You'll need this for the `GEMINI_API_KEY` environment variable

---

## 5. Environment Variables Configuration

After completing the Google Cloud setup, configure your environment variables:

### Backend (.env)
```env
# Google Gemini AI
GEMINI_API_KEY=your_gemini_api_key_here

# Database
DATABASE_URL=postgresql://username:password@localhost/dentalux_db

# JWT Secret
SECRET_KEY=your_super_secret_jwt_key_here

# NextAuth Secret (must match frontend)
NEXTAUTH_SECRET=your_nextauth_secret_here
```

### Frontend (.env.local)
```env
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_nextauth_secret_here

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here

# Backend API
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## 6. Production Configuration

### For Production Deployment:

1. **Update OAuth Consent Screen:**
   - Change from "Testing" to "In production"
   - Add your production domain to authorized origins

2. **Update Redirect URIs:**
   - Add your production domain redirect URIs
   - Remove localhost URIs for security

3. **API Key Restrictions:**
   - Add HTTP referrer restrictions for your production domain
   - Consider IP restrictions if using server-to-server calls

4. **Environment Variables:**
   - Use secure secret management (Google Secret Manager, etc.)
   - Update all URLs to production domains

---

## 7. Security Best Practices

### API Key Security
- Never commit API keys to version control
- Use environment variables or secret management services
- Restrict API keys to specific APIs and domains
- Rotate keys regularly

### OAuth Security
- Use HTTPS in production
- Implement proper CSRF protection
- Validate redirect URIs strictly
- Monitor OAuth usage and logs

### General Security
- Enable audit logging in Google Cloud
- Set up monitoring and alerting
- Use least privilege access principles
- Regular security reviews

---

## 8. Monitoring and Logging

### Enable API Monitoring
1. Go to "APIs & Services" > "Dashboard"
2. Monitor API usage and quotas
3. Set up alerts for unusual activity

### Cloud Logging
1. Go to "Logging" in Google Cloud Console
2. Monitor API requests and errors
3. Set up log-based alerts

---

## 9. Troubleshooting

### Common Issues

**"OAuth Error: redirect_uri_mismatch"**
- Check that redirect URIs in Google Cloud match your application URLs exactly
- Ensure no trailing slashes or extra characters

**"API Key Invalid"**
- Verify the API key is correctly copied
- Check that the required APIs are enabled
- Ensure API key restrictions allow your domain/IP

**"Consent Screen Not Configured"**
- Complete the OAuth consent screen setup
- Add your email as a test user during development

**"Quota Exceeded"**
- Check API quotas in Google Cloud Console
- Request quota increases if needed
- Implement proper rate limiting in your application

### Getting Help
- Google Cloud Support: [https://cloud.google.com/support](https://cloud.google.com/support)
- Google Cloud Documentation: [https://cloud.google.com/docs](https://cloud.google.com/docs)
- Stack Overflow: Tag questions with `google-cloud-platform`

---

## 10. Cost Management

### Free Tier Limits
- Google OAuth: Free for most use cases
- Gemini AI: Check current pricing and free tier limits
- Monitor usage to avoid unexpected charges

### Cost Optimization
- Set up billing alerts
- Monitor API usage regularly
- Implement caching where appropriate
- Use API quotas to control costs

---

This completes the Google Cloud Console setup for the Dentalux SaaS platform. Make sure to keep your credentials secure and follow security best practices throughout development and deployment.