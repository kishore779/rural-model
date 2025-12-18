@echo off
echo ========================================
echo Testing Medical AI Integration
echo ========================================
echo.
echo This will test the medical AI analysis endpoint
echo Make sure backend server is running on port 8000
echo.
pause
echo.
echo Testing with sample symptoms...
echo.

curl -X POST http://127.0.0.1:8000/api/analyze-text ^
  -H "Content-Type: application/json" ^
  -d "{\"text\": \"Patient has fever for 3 days, headache, and body pain\", \"language\": \"en\", \"patient_info\": {\"name\": \"Test Patient\", \"age\": 30, \"gender\": \"Male\"}}"

echo.
echo.
echo ========================================
echo Test Complete
echo ========================================
echo.
echo If you see JSON output with analysis above, Medical AI is working!
echo If you see an error, check:
echo   1. Backend server is running
echo   2. Ollama service is running
echo   3. Run: ollama list (to see available models)
echo.
pause
