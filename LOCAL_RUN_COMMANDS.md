# CropYieldAI - Local Run Instructions

## Exact Commands to Run Locally

### Step 1: Install Node Dependencies

```bash
npm install
```

**What it does**: Installs all JavaScript/TypeScript dependencies including React, TanStack Router, Supabase, and UI components.

**Expected output**:
```
added XXX packages in X.XXs
```

### Step 2: Set Up Python Environment

#### On Windows:

```bash
# Create virtual environment
python -m venv venv

# Activate it
call venv\Scripts\activate.bat

# Install Python dependencies
pip install joblib scikit-learn
```

#### On macOS/Linux:

```bash
# Create virtual environment
python -m venv venv

# Activate it
source venv/bin/activate

# Install Python dependencies
pip install joblib scikit-learn
```

**Expected output**:
```
Successfully installed joblib scikit-learn
```

### Step 3: Configure Environment Variables

Create a `.env` file in the project root with:

```env
# Required: Supabase Configuration
VITE_SUPABASE_URL=https://tysfaajkeiwmowbcrrof.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY_HERE

# Optional but recommended: Weather API
OPENWEATHER_API_KEY=YOUR_OPENWEATHER_API_KEY_HERE
VITE_OPENWEATHER_API_KEY=YOUR_OPENWEATHER_API_KEY_HERE

# Optional: AI Assistant (for farming advice feature)
GROQ_API_KEY=YOUR_GROQ_API_KEY_HERE
```

**How to get keys**:
- **Supabase**: https://supabase.com → Create project → Settings → API keys
- **OpenWeather**: https://openweathermap.org/api → Sign up → Get free API key
- **Groq**: https://console.groq.com → Sign up → Create API key

### Step 4: Verify Model Files

Check if these files exist in the project root:

```bash
# Windows
dir *.pkl

# macOS/Linux
ls *.pkl
```

You should see:
- `yield_model.pkl`
- `crop_encoder.pkl`
- `state_encoder.pkl`

**If files are missing**: The app will still work with a fallback prediction engine, but accuracy will be lower.

### Step 5: Start Development Server

Make sure Python virtual environment is active, then run:

```bash
npm run dev
```

**Expected output**:
```
  VITE v7.x.x  ready in XXX ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

### Step 6: Open in Browser

```
http://localhost:5173
```

You should see the CropYieldAI landing page.

---

## Complete Setup in One Go (Windows)

```bash
REM Install Node dependencies
npm install

REM Create and activate Python environment
python -m venv venv
call venv\Scripts\activate.bat

REM Install Python packages
pip install joblib scikit-learn

REM Start dev server
npm run dev
```

Then:
1. Open http://localhost:5173 in your browser
2. Click "Get Started" or "Login"
3. Create a test account

---

## Complete Setup in One Go (macOS/Linux)

```bash
# Install Node dependencies
npm install

# Create and activate Python environment
python -m venv venv
source venv/bin/activate

# Install Python packages
pip install joblib scikit-learn

# Start dev server
npm run dev
```

Then:
1. Open http://localhost:5173 in your browser
2. Click "Get Started" or "Login"
3. Create a test account

---

## Test the Features

After starting the server (`npm run dev`), test each feature:

### 1. Test Registration
```
URL: http://localhost:5173/auth
Action: Click "Register" → Fill form → Create Account
Expected: Account created, redirects to dashboard
```

### 2. Test Prediction Form
```
URL: http://localhost:5173/predict
Action: Fill crop details:
  - Crop: Select "Wheat"
  - Area: Enter 10.5
  - Temperature: Enter 25.5
  - Rainfall: Enter 450.75
  - Humidity: Enter 65.5
  - N: Enter 80.5
  - P: Enter 60.5
  - K: Enter 60.5
  - pH: Enter 6.5
Click: "Predict"
Expected: Shows yield prediction in multiple units
```

### 3. Test Weather Auto-Fill
```
URL: http://localhost:5173/predict
Action: Click "Use Current Weather" button
Expected: Temperature, Rainfall, Humidity fields update
```

### 4. Test Dashboard
```
URL: http://localhost:5173/dashboard
Expected: Shows statistics and prediction trends
```

### 5. Test History
```
URL: http://localhost:5173/history
Action: Make a few predictions first
Expected: All predictions listed with export to CSV
```

### 6. Test AI Assistant
```
URL: http://localhost:5173/assistant
Action: Type "How do I improve wheat yield?"
Expected: AI responds with farming advice
```

### 7. Test Logout
```
Action: Click "Logout" in navbar
Expected: Redirects to login page
```

---

## Common Issues & Solutions

### Issue: "Python model server error"
**Solution**:
```bash
# Check Python is installed
python --version

# Reinstall dependencies
pip install joblib scikit-learn

# Check model files exist
dir *.pkl  # Windows
ls *.pkl   # macOS/Linux

# If files missing, app will use fallback prediction
```

### Issue: "Weather API error"
**Solution**:
```
1. Verify OPENWEATHER_API_KEY in .env
2. Get free key: https://openweathermap.org/api
3. Restart dev server after updating .env
4. Or disable geolocation permission and enter values manually
```

### Issue: "Can't login / Database error"
**Solution**:
```
1. Check VITE_SUPABASE_URL is correct
2. Check VITE_SUPABASE_ANON_KEY is correct
3. Verify Supabase project is active
4. Check Row Level Security is enabled
5. Restart dev server
```

### Issue: "AI Assistant not responding"
**Solution**:
```
1. Check GROQ_API_KEY in .env
2. Get key: https://console.groq.com
3. Verify API key has no typos
4. Restart dev server
5. Or feature works without AI (just shows farming tips)
```

### Issue: Port 5173 already in use
**Solution**:
```bash
# Use different port
npm run dev -- --port 5174
# Then access http://localhost:5174
```

---

## Troubleshooting Commands

### Check Node Installation
```bash
node --version
npm --version
```

### Check Python Installation
```bash
python --version
pip --version
```

### Check Dependencies
```bash
npm list --depth=0
pip list
```

### Clear and Reinstall
```bash
# Clear npm cache
npm cache clean --force
rm -rf node_modules package-lock.json

# Reinstall
npm install

# Clear Python cache
rm -rf venv
python -m venv venv
call venv\Scripts\activate.bat  # Windows
source venv/bin/activate         # macOS/Linux
pip install joblib scikit-learn
```

### View Server Logs
The terminal running `npm run dev` shows all logs:
- Python model server startup
- API requests
- Error messages
- Warning messages

---

## Production Build

When ready to deploy:

```bash
# Build the application
npm run build

# This creates optimized files in dist/ folder
# Output shows bundle size

# Preview production build
npm run preview
# Opens http://localhost:4173
```

---

## Key Environment Variables Explained

| Variable | Required | Purpose | Get From |
|----------|----------|---------|----------|
| VITE_SUPABASE_URL | Yes | Backend database connection | Supabase dashboard |
| VITE_SUPABASE_ANON_KEY | Yes | Auth and database access | Supabase dashboard |
| OPENWEATHER_API_KEY | No | Live weather data | openweathermap.org |
| VITE_OPENWEATHER_API_KEY | No | Weather (client-side) | openweathermap.org |
| GROQ_API_KEY | No | AI Assistant responses | console.groq.com |

---

## What Each npm Script Does

```bash
npm run dev          # Start development server with hot reload
npm run build        # Create production build (optimized)
npm run build:dev    # Build in development mode
npm run preview      # Preview production build locally
npm run lint         # Check code quality
npm run format       # Auto-format code
```

---

## Project runs successfully when you see:

1. ✅ No errors in terminal during `npm run dev`
2. ✅ Browser opens to http://localhost:5173
3. ✅ Can create account and login
4. ✅ Can make predictions
5. ✅ Dashboard shows saved predictions
6. ✅ AI Assistant responds to messages

---

## Stuck? Try This

1. Check all error messages in terminal and browser console (F12)
2. Verify all keys in .env file
3. Ensure Python environment is activated
4. Restart dev server: Ctrl+C then `npm run dev`
5. Clear browser cache: Ctrl+Shift+Delete
6. Check that model files exist

---

## Support Resources

- **Code errors**: Check browser console (F12) and terminal logs
- **API errors**: Check Supabase, OpenWeather, and Groq dashboards
- **Python errors**: See terminal running `npm run dev`
- **Database errors**: Check Supabase project status
- **Network errors**: Check internet connection and firewall

---

## Success! 🎉

Once running locally, you can:
- ✅ Make crop yield predictions
- ✅ View weather-based adjustments
- ✅ Save prediction history
- ✅ View dashboard analytics
- ✅ Chat with AI Assistant
- ✅ Export data as CSV
- ✅ Manage user account

**Happy farming! 🌾**
