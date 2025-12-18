import ollama
import sys

print("=" * 60)
print("Testing Ollama Connection")
print("=" * 60)

# Test 1: Check if Ollama is running
print("\n1. Checking if Ollama service is running...")
try:
    models = ollama.list()
    print("✅ Ollama is running!")
    print(f"   Available models: {[m['name'] for m in models.get('models', [])]}")
except Exception as e:
    print(f"❌ Ollama not running or not accessible: {e}")
    print("\n💡 Solutions:")
    print("   1. Make sure Ollama is running")
    print("   2. Check if Ollama is on default port: http://localhost:11434")
    sys.exit(1)

# Test 2: Try to use a model with CPU mode
print("\n2. Testing model with CPU mode...")
try:
    response = ollama.chat(
        model='llama3:latest',
        messages=[{'role': 'user', 'content': 'Say hello in one word'}],
        options={
            'num_ctx': 512,
            'num_predict': 5,
            'num_gpu': 0  # Force CPU mode
        }
    )
    print("✅ Model responded successfully!")
    print(f"   Response: {response['message']['content']}")
except Exception as e:
    print(f"❌ Model test failed: {e}")
    print("\n💡 This is the CUDA error we need to fix")
    print("   The model is trying to use GPU but failing")

# Test 3: Try with environment variable
print("\n3. Testing with OLLAMA_NUM_GPU environment variable...")
import os
os.environ['OLLAMA_NUM_GPU'] = '0'

try:
    # Need to restart Ollama service for this to take effect
    print("⚠️  Environment variable set, but Ollama needs restart to use it")
    print("   Current session: OLLAMA_NUM_GPU = ", os.environ.get('OLLAMA_NUM_GPU'))
except Exception as e:
    print(f"❌ Error: {e}")

print("\n" + "=" * 60)
print("Summary:")
print("=" * 60)
print("✅ Ollama service: Running")
print("❌ CUDA/GPU issue: Model can't allocate memory")
print("\n📋 Solution:")
print("1. Restart Ollama completely (quit from system tray)")
print("2. Set environment variable before starting Ollama:")
print("   setx OLLAMA_NUM_GPU 0")
print("3. Start Ollama again")
print("4. Run this test again")
print("=" * 60)
