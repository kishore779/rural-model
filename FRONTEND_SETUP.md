# Rural Health AI - Setup Guide

## 🚀 Quick Start

### Backend Setup

1. **Navigate to backend directory:**
```bash
cd backend
```

2. **Install Python dependencies:**
```bash
pip install fastapi uvicorn[standard] python-multipart aiofiles
pip install openai-whisper soundfile numpy torch pydub pyaudio
```

3. **Start the backend server:**
```bash
python main.py
```

Server will run at: `http://127.0.0.1:8000`

### Frontend Setup

1. **Navigate to frontend directory:**
```bash
cd frontend
```

2. **Install Node dependencies:**
```bash
npm install
```

3. **Start React development server:**
```bash
npm start
```

React app will run at: `http://localhost:3000`

4. **Run as Electron app (Optional):**
```bash
npm run electron-dev
```

## 📦 Features

✅ **Voice Recording** - Real-time speech-to-text transcription  
✅ **Multi-language Support** - 18+ Indian & international languages  
✅ **Text Input** - Direct symptom entry  
✅ **Patient Management** - Track patient information  
✅ **AI Analysis** - Medical assessment (when AI service available)  
✅ **Case History** - View and export past cases  
✅ **SOAP Notes** - Auto-generated clinical documentation  

## 🌍 Supported Languages

- English, Tamil, Hindi, Telugu, Kannada, Malayalam
- Bengali, Gujarati, Marathi, Punjabi, Urdu
- And 99+ more languages for auto-detection

## 🛠️ Current Status

**Working:**
- ✅ Voice recording and transcription
- ✅ Text input
- ✅ Patient form
- ✅ Case history and export
- ✅ Multi-language support
- ✅ Beautiful UI with Electron

**Requires Setup:**
- ⚠️ Translation service (install: `pip install googletrans==4.0.0rc1 indictrans`)
- ⚠️ Medical AI service (install Ollama and run local LLM)

## 📝 Usage

1. **Start Backend:** `python backend/main.py`
2. **Start Frontend:** `npm start` in frontend directory
3. **Open browser:** Navigate to `http://localhost:3000`
4. **Fill patient info** in the form
5. **Choose input method:**
   - **Voice:** Click mic, speak, click stop
   - **Text:** Type symptoms and click analyze
6. **View results** on the right panel
7. **Check history** in the History tab

## 🔧 Troubleshooting

**Backend won't start:**
- Make sure port 8000 is not in use
- Check Python version (3.8+)
- Verify all packages installed: `pip list`

**Frontend won't start:**
- Delete `node_modules` and run `npm install` again
- Check Node version (14+)
- Clear npm cache: `npm cache clean --force`

**Microphone not working:**
- Allow microphone permissions in browser
- Check Windows privacy settings
- Try refreshing the page

**"Backend Offline" message:**
- Ensure backend server is running
- Check if port 8000 is accessible
- Look for errors in backend terminal

## 🎯 Next Steps

1. Install optional services for full functionality
2. Customize patient form fields
3. Add custom medical templates
4. Configure cloud deployment
5. Add authentication/security

## 📞 Support

For issues or questions, check the backend logs and browser console for detailed error messages.

---

**Built with:** React, Electron, FastAPI, Whisper AI, Tailwind CSS
