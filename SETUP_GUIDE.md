# CropYieldAI Setup & Installation Guide

## Prerequisites

- Node.js 18+ and npm
- Python 3.8+
- Git
- Supabase account
- OpenWeather API key
- Groq API key (for AI Assistant)

## Installation Steps

### 1. Clone and Install Dependencies

```bash
# Install Node.js dependencies
npm install

# Create Python virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
call venv\Scripts\activate.bat
# On macOS/Linux:
source venv/bin/activate

# Install Python dependencies
pip install joblib scikit-learn
```

### 2. Environment Configuration

Create a `.env` file in the project root:

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://tysfaajkeiwmowbcrrof.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here

# Weather API
OPENWEATHER_API_KEY=your_openweather_api_key_here
VITE_OPENWEATHER_API_KEY=your_openweather_api_key_here

# AI Assistant
GROQ_API_KEY=your_groq_api_key_here

# Python
PYTHON=python
```

### 3. Model Files Setup

Ensure these files exist in the project root:

- `yield_model.pkl` - Trained machine learning model
- `crop_encoder.pkl` - Crop label encoder
- `state_encoder.pkl` - State label encoder

If missing, the system will use a fallback prediction engine.

### 4. Database Setup

The database tables are automatically created when:
- The application first connects to Supabase
- Users register new accounts

**Manual setup** (if needed):

```sql
-- Run these migrations in your Supabase project

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  name TEXT,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create predictions table
CREATE TABLE public.predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  crop TEXT NOT NULL,
  area NUMERIC NOT NULL,
  temperature NUMERIC NOT NULL,
  rainfall NUMERIC NOT NULL,
  humidity NUMERIC NOT NULL,
  nitrogen NUMERIC NOT NULL,
  phosphorus NUMERIC NOT NULL,
  potassium NUMERIC NOT NULL,
  ph NUMERIC NOT NULL,
  yield_ton_per_hectare NUMERIC NOT NULL,
  kg_per_acre NUMERIC NOT NULL,
  mann_per_acre NUMERIC NOT NULL,
  estimated_production_tons NUMERIC NOT NULL,
  estimated_production_mann NUMERIC NOT NULL,
  yield_category TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Set up Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.predictions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own profile select" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "own predictions all" ON public.predictions FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
```

### 5. Start Development Server

```bash
# Make sure virtual environment is active
# On Windows:
call venv\Scripts\activate.bat
# On macOS/Linux:
source venv/bin/activate

# Start the development server
npm run dev
```

The app will be available at `http://localhost:5173`

## Testing the Application

### 1. Create Test Account
- Go to http://localhost:5173/auth
- Click "Register"
- Enter test credentials

### 2. Test Prediction Flow
- Navigate to /predict page
- Fill in crop details
- Click "Use Current Weather" to auto-fill weather data
- Click "Predict" button
- Verify results display correctly

### 3. Test Features
- **Weather Integration**: Check weather auto-fill button
- **Model Loading**: Watch Python server startup in terminal
- **Database**: Check if predictions save to dashboard
- **AI Assistant**: Ask a farming question in /assistant page
- **History**: Check if predictions appear in /history page

## Troubleshooting

### Python Model Server Not Starting

```bash
# Check if Python is accessible
python --version

# Install missing dependencies
pip install joblib scikit-learn

# Run the model server directly to see errors
python python/model_server.py
```

### Model Files Not Found

```bash
# Check if model files exist
ls *.pkl
# or on Windows:
dir *.pkl

# The system will use fallback prediction if files are missing
# This provides reasonable estimates but is less accurate
```

### Weather API Not Working

1. Verify OPENWEATHER_API_KEY in .env
2. Get free key from: https://openweathermap.org/api
3. Restart dev server after updating .env

### AI Assistant Not Responding

1. Verify GROQ_API_KEY in .env
2. Get free key from: https://console.groq.com
3. Check Groq API status
4. Restart dev server

### Database Connection Issues

1. Verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
2. Check Supabase project status
3. Verify Row Level Security policies are set

## Build for Production

```bash
# Build the application
npm run build

# Preview production build
npm run preview
```

## Key Features

✅ **Numeric Input Validation**: All numeric fields accept decimals (10, 10.5, 12.75)
✅ **Weather Integration**: Auto-fetch and fill weather data
✅ **Model Validation**: Automatic feature count detection
✅ **State Handling**: State auto-applied internally (Punjab)
✅ **Crop Dropdown**: Loads from model encoder
✅ **Prediction Output**: Displays yield in multiple units
✅ **Agricultural Adjustments**: Realistic yield optimization
✅ **Error Handling**: User-friendly error messages
✅ **Database**: Auto-saves all predictions
✅ **AI Assistant**: Groq-powered farming advice

## Project Structure

```
├── src/
│   ├── routes/              # Page components
│   ├── lib/                 # Server functions
│   ├── components/          # UI components
│   ├── integrations/        # Supabase config
│   └── utils/              # Utility functions
├── python/
│   └── model_server.py     # Python model service
├── supabase/
│   ├── config.toml         # Supabase config
│   └── migrations/         # Database migrations
└── .env                    # Environment variables
```

## Support

For issues or questions:
1. Check error messages in browser console
2. Check server logs in terminal
3. Verify all API keys are correctly configured
4. Ensure model files exist or accept fallback mode

## License

This project is built as a Final Year Project at UAF Toba Tek Singh.
