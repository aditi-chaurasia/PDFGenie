import './style.css'
import * as pdfjsLib from 'pdfjs-dist/build/pdf';

// Configure PDF.js worker - use absolute URL
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `${window.location.origin}/pdf.worker.js`;
}

class PDFChatApp {
  constructor() {
    this.pdfText = '';
    this.geminiKey = '';
    this.pdfProcessed = false;
    this.isListening = false;
    this.speechRecognition = null;
    this.chatHistory = [];
    this.init();
  }

  init() {
    this.render();
    this.attachEventListeners();
    this.setupSpeechRecognition();
  }

  render() {
    const app = document.getElementById('app');
    if (!this.pdfProcessed) {
      app.innerHTML = `
        <div class="min-h-screen bg-gray-950 text-gray-100 py-8 px-4 flex items-center justify-center">
          <div class="w-full max-w-xl bg-gray-900 rounded-2xl shadow-2xl p-8 border border-gray-800">
            <div class="text-center mb-8">
              <h1 class="text-4xl font-extrabold text-gray-100 mb-2 tracking-tight">Chat with PDF</h1>
              <p class="text-gray-400">Upload a PDF and ask questions about it using Gemini AI</p>
            </div>
            <div class="mb-4">
              <label for="geminiKey" class="block text-sm font-medium text-gray-300 mb-2">
                Gemini API Key
              </label>
              <input
                type="password"
                id="geminiKey"
                placeholder="Enter your Gemini API key"
                class="w-full px-3 py-2 border border-gray-800 bg-gray-950 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition"
              />
              <p class="text-xs text-gray-500 mt-1">
                Get your API key from <a href="https://makersuite.google.com/app/apikey" target="_blank" class="text-blue-400 hover:underline">Google AI Studio</a>
              </p>
            </div>
            <div class="mb-4">
              <label for="pdfFile" class="block text-sm font-medium text-gray-300 mb-2">
                Upload PDF
              </label>
              <input
                type="file"
                id="pdfFile"
                accept=".pdf"
                class="w-full px-3 py-2 border border-gray-800 bg-gray-950 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition"
              />
            </div>
            <div class="mb-4">
              <div class="flex items-center gap-2 mb-2">
                <span class="text-sm font-medium text-gray-300">Or try with a sample document:</span>
              </div>
              <button
                id="loadSampleBtn"
                class="w-full bg-purple-700 text-white py-2 px-4 rounded-lg hover:bg-purple-800 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:ring-offset-2 transition-colors font-semibold shadow flex items-center justify-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-5 h-5">
                  <path fill-rule="evenodd" d="M4.93 1.31a41.401 41.401 0 0110.14 0C16.194 1.45 17 2.414 17 3.517V18.25a.75.75 0 01-1.075.676l-2.8-1.344-2.8 1.344a.75.75 0 01-.65 0l-2.8-1.344-2.8 1.344A.75.75 0 013 18.25V3.517c0-1.103.806-2.068 1.93-2.207z" clip-rule="evenodd" />
                </svg>
                Load Sample Document (AI in Business Guide)
              </button>
              <p class="text-xs text-gray-500 mt-1">
                Click to load a sample document about AI in modern business (~800 words)
              </p>
            </div>
            <button
              id="processBtn"
              class="w-full bg-blue-700 text-white py-2 px-4 rounded-lg hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 transition-colors font-semibold shadow"
            >
              Process PDF
            </button>
            <div id="loading" class="hidden text-center mt-4">
              <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400"></div>
              <p class="mt-2 text-gray-400">Processing...</p>
            </div>
          </div>
        </div>
      `;
    } else {
      app.innerHTML = `
        <div class="min-h-screen bg-gray-950 text-gray-100 py-8 px-4 flex flex-col md:flex-row gap-8">
          <div class="md:w-1/2 w-full flex flex-col">
            <div class="flex items-center justify-between mb-2">
              <h2 class="text-lg font-bold text-gray-100 tracking-tight">Extracted PDF Text</h2>
              <button id="backBtn" class="text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1 rounded-lg border border-gray-700 transition-colors">Back</button>
            </div>
            <div id="pdfTextBox" class="bg-gray-900 border border-gray-800 rounded-xl p-4 flex-1 overflow-y-auto text-sm text-gray-300 whitespace-pre-line shadow-inner leading-relaxed"></div>
          </div>
          <div class="md:w-1/2 w-full flex flex-col">
            <div class="bg-gray-900 rounded-2xl shadow-2xl p-6 flex-1 flex flex-col border border-gray-800">
              <h2 class="text-xl font-bold text-gray-100 mb-4 tracking-tight">Ask Questions</h2>
              <div class="flex gap-2 mb-4 items-center">
                <input
                  type="text"
                  id="questionInput"
                  placeholder="Ask a question about your PDF..."
                  class="flex-1 px-3 py-2 border border-gray-800 bg-gray-950 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent transition"
                />
                <button
                  id="micBtn"
                  class="p-2 rounded-full border border-gray-800 bg-gray-950 text-gray-300 hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-green-600 transition-colors"
                  title="Speak your question"
                >
                  <span id="micIcon">${this.isListening ? this.getMicActiveIcon() : this.getMicIcon()}</span>
                </button>
                <button
                  id="askBtn"
                  class="bg-green-700 text-white py-2 px-6 rounded-lg hover:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2 transition-colors font-semibold shadow"
                >
                  Ask
                </button>
              </div>
              
              <!-- Sample Questions Section -->
              <div id="sampleQuestions" class="mb-4 p-3 bg-gray-800 rounded-lg border border-gray-700">
                <h3 class="text-sm font-semibold text-gray-300 mb-2">Sample Questions:</h3>
                <div class="grid grid-cols-1 gap-1 text-xs">
                  <button class="text-left text-blue-400 hover:text-blue-300 transition-colors" onclick="document.getElementById('questionInput').value='What are the key components of AI systems?'; document.getElementById('questionInput').focus();">
                    • What are the key components of AI systems?
                  </button>
                  <button class="text-left text-blue-400 hover:text-blue-300 transition-colors" onclick="document.getElementById('questionInput').value='How is AI used in customer service?'; document.getElementById('questionInput').focus();">
                    • How is AI used in customer service?
                  </button>
                  <button class="text-left text-blue-400 hover:text-blue-300 transition-colors" onclick="document.getElementById('questionInput').value='What are the main challenges of implementing AI?'; document.getElementById('questionInput').focus();">
                    • What are the main challenges of implementing AI?
                  </button>
                  <button class="text-left text-blue-400 hover:text-blue-300 transition-colors" onclick="document.getElementById('questionInput').value='Summarize the future trends in AI'; document.getElementById('questionInput').focus();">
                    • Summarize the future trends in AI
                  </button>
                </div>
              </div>
              
              <div class="flex gap-2 mb-4">
                <button
                  id="generateFlashcardsBtn"
                  class="bg-purple-700 text-white py-2 px-4 rounded-lg hover:bg-purple-800 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:ring-offset-2 transition-colors font-semibold shadow flex items-center gap-2"
                  title="Generate flashcards from chat"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4">
                    <path d="M5.5 3A2.5 2.5 0 003 5.5v2A2.5 2.5 0 005.5 10h2A2.5 2.5 0 0010 7.5v-2A2.5 2.5 0 008.5 3h-2zM6 5.5a.5.5 0 01.5-.5h2a.5.5 0 01.5.5v2a.5.5 0 01-.5.5h-2a.5.5 0 01-.5-.5v-2zM5.5 11A2.5 2.5 0 003 13.5v2A2.5 2.5 0 005.5 18h2a2.5 2.5 0 002.5-2.5v-2A2.5 2.5 0 008.5 11h-2zM6 13.5a.5.5 0 01.5-.5h2a.5.5 0 01.5.5v2a.5.5 0 01-.5.5h-2a.5.5 0 01-.5-.5v-2zM13.5 3A2.5 2.5 0 0011 5.5v2A2.5 2.5 0 0013.5 10h2A2.5 2.5 0 0018 7.5v-2A2.5 2.5 0 0015.5 3h-2zM14 5.5a.5.5 0 01.5-.5h2a.5.5 0 01.5.5v2a.5.5 0 01-.5.5h-2a.5.5 0 01-.5-.5v-2zM13.5 11A2.5 2.5 0 0011 13.5v2A2.5 2.5 0 0013.5 18h2a2.5 2.5 0 002.5-2.5v-2A2.5 2.5 0 0015.5 11h-2zM14 13.5a.5.5 0 01.5-.5h2a.5.5 0 01.5.5v2a.5.5 0 01-.5.5h-2a.5.5 0 01-.5-.5v-2z" />
                  </svg>
                  Generate Flashcards
                </button>
                <button
                  id="exportBtn"
                  class="bg-blue-700 text-white py-2 px-4 rounded-lg hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 transition-colors font-semibold shadow flex items-center gap-2"
                  title="Export chat history"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4">
                    <path fill-rule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clip-rule="evenodd" />
                  </svg>
                  Export
                </button>
                <div class="relative">
                  <button
                    id="exportDropdownBtn"
                    class="bg-blue-600 text-white py-2 px-3 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 transition-colors"
                    title="Export options"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4">
                      <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
                    </svg>
                  </button>
                  <div id="exportDropdown" class="hidden absolute right-0 mt-2 w-48 bg-gray-800 rounded-lg shadow-xl border border-gray-700 z-10">
                    <button
                      id="exportTxtBtn"
                      class="w-full text-left px-4 py-2 text-gray-300 hover:bg-gray-700 rounded-t-lg transition-colors"
                    >
                      Export as Text
                    </button>
                    <button
                      id="exportMdBtn"
                      class="w-full text-left px-4 py-2 text-gray-300 hover:bg-gray-700 transition-colors"
                    >
                      Export as Markdown
                    </button>
                    <button
                      id="exportSummaryBtn"
                      class="w-full text-left px-4 py-2 text-gray-300 hover:bg-gray-700 rounded-b-lg transition-colors"
                    >
                      Export Summary
                    </button>
                  </div>
                </div>
              </div>

              <div id="chatHistory" class="space-y-4 flex-1 overflow-y-auto"></div>
            </div>
          </div>
          <div id="loading" class="hidden text-center fixed top-0 left-0 w-full h-full bg-black bg-opacity-40 z-50 flex flex-col items-center justify-center">
            <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400"></div>
            <p class="mt-2 text-gray-400">Processing...</p>
          </div>
        </div>
      `;
    }
    // Add direct event listeners after rendering
    setTimeout(() => {
      const micBtn = document.getElementById('micBtn');
      if (micBtn) {
        micBtn.addEventListener('click', (e) => {
          this.toggleMic();
        });
      }
      
      // Add export button event listeners
      const exportBtn = document.getElementById('exportBtn');
      if (exportBtn) {
        exportBtn.addEventListener('click', (e) => {
          this.exportAsText();
        });
      }
      
      // Add export dropdown event listeners
      const exportDropdownBtn = document.getElementById('exportDropdownBtn');
      if (exportDropdownBtn) {
        exportDropdownBtn.addEventListener('click', (e) => {
          this.toggleExportDropdown();
        });
      }
      
      const exportTxtBtn = document.getElementById('exportTxtBtn');
      if (exportTxtBtn) {
        exportTxtBtn.addEventListener('click', (e) => {
          this.exportAsText();
        });
      }
      
      const exportMdBtn = document.getElementById('exportMdBtn');
      if (exportMdBtn) {
        exportMdBtn.addEventListener('click', (e) => {
          this.exportAsMarkdown();
        });
      }
      
      const exportSummaryBtn = document.getElementById('exportSummaryBtn');
      if (exportSummaryBtn) {
        exportSummaryBtn.addEventListener('click', (e) => {
          this.exportSummary();
        });
      }
      

    }, 0);
  }

  attachEventListeners() {
    document.addEventListener('click', (e) => {
      // Robust event delegation for speakBtn
      const speakBtn = e.target.closest('button[id^="speakBtn-"]');
      if (speakBtn) {
        const idx = speakBtn.getAttribute('data-idx');
        this.speakAnswer(idx);
        return;
      }
      
      // ...rest of your event logic...
      if (e.target && e.target.id === 'processBtn') this.processPDF();
      if (e.target && e.target.id === 'loadSampleBtn') this.loadSampleDocument();
      if (e.target && e.target.id === 'askBtn') this.askQuestion();
      if (e.target && e.target.id === 'backBtn') this.resetApp();
      if (e.target && e.target.id === 'micBtn') this.toggleMic();
      if (e.target && e.target.id === 'generateFlashcardsBtn') this.generateFlashcards();
    });
    
    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
      const dropdown = document.getElementById('exportDropdown');
      const dropdownBtn = document.getElementById('exportDropdownBtn');
      if (dropdown && !dropdown.contains(e.target) && !dropdownBtn.contains(e.target)) {
        dropdown.classList.add('hidden');
      }
    });
    
    document.addEventListener('keypress', (e) => {
      if (e.target && e.target.id === 'questionInput' && e.key === 'Enter') this.askQuestion();
    });
  }

  setupSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.speechRecognition = new SpeechRecognition();
      this.speechRecognition.lang = 'en-US';
      this.speechRecognition.interimResults = false;
      this.speechRecognition.maxAlternatives = 1;
      this.speechRecognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        document.getElementById('questionInput').value = transcript;
        this.isListening = false;
        this.updateMicIcon();
      };
      this.speechRecognition.onstart = () => {
        this.isListening = true;
        this.updateMicIcon();
      };
      this.speechRecognition.onend = () => {
        this.isListening = false;
        this.updateMicIcon();
      };
      this.speechRecognition.onerror = (event) => {
        this.updateMicIcon();
      };
    } else {
    }
  }

  toggleMic() {
    if (!this.speechRecognition) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }
    if (this.isListening) {
      this.speechRecognition.stop();
    } else {
      this.speechRecognition.start();
    }
  }

  updateMicIcon() {
    const micIcon = document.getElementById('micIcon');
    if (micIcon) {
      micIcon.innerHTML = this.isListening ? this.getMicActiveIcon() : this.getMicIcon();
    }
  }

  getMicIcon() {
    // Minimal, professional mic icon
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-6 h-6"><path d="M7 4a3 3 0 0 1 6 0v6a3 3 0 1 1-6 0V4Z" /><path d="M5.5 9.643a.75.75 0 0 0-1.5 0V10c0 3.06 2.29 5.585 5.25 5.954V17.5h-1.5a.75.75 0 0 0 0 1.5h4.5a.75.75 0 0 0 0-1.5h-1.5v-1.546A6.001 6.001 0 0 0 16 10v-.357a.75.75 0 0 0-1.5 0V10a4.5 4.5 0 0 1-9 0v-.357Z" /></svg>`;
  }

  getMicActiveIcon() {
    // Minimal, professional mic icon with accent
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-6 h-6 animate-pulse text-green-400"><path d="M7 4a3 3 0 0 1 6 0v6a3 3 0 1 1-6 0V4Z" /><path d="M5.5 9.643a.75.75 0 0 0-1.5 0V10c0 3.06 2.29 5.585 5.25 5.954V17.5h-1.5a.75.75 0 0 0 0 1.5h4.5a.75.75 0 0 0 0-1.5h-1.5v-1.546A6.001 6.001 0 0 0 16 10v-.357a.75.75 0 0 0-1.5 0V10a4.5 4.5 0 0 1-9 0v-.357Z" /></svg>`;
  }

  speakAnswer(idx) {
    if (window.speechSynthesis.speaking) {
      // If already speaking, stop
      window.speechSynthesis.cancel();
      return;
    }
    const answerDiv = document.getElementById(`aiAnswer-${idx}`);
    if (answerDiv) {
      const text = answerDiv.textContent;
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
    }
  }

















  async loadSampleDocument() {
    const geminiKey = document.getElementById('geminiKey').value.trim();

    if (!geminiKey) {
      alert('Please enter your Gemini API key first');
      return;
    }

    this.geminiKey = geminiKey;
    this.showLoading(true);

    try {
      // Load the sample document content
      const response = await fetch('/sample-document.txt');
      if (!response.ok) {
        throw new Error('Failed to load sample document');
      }
      
      const text = await response.text();
      this.pdfText = text;
      this.pdfProcessed = true;
      this.render();
      document.getElementById('pdfTextBox').textContent = text;
      this.addMessage('System', 'Sample document loaded successfully! You can now ask questions about AI in modern business.', 'system');
    } catch (error) {
      alert('Error loading sample document. Please try again.');
    } finally {
      this.showLoading(false);
    }
  }

  async processPDF() {
    const geminiKey = document.getElementById('geminiKey').value.trim();
    const pdfFile = document.getElementById('pdfFile').files[0];

    if (!geminiKey) {
      alert('Please enter your Gemini API key');
      return;
    }
    if (!pdfFile) {
      alert('Please select a PDF file');
      return;
    }

    this.geminiKey = geminiKey;
    this.showLoading(true);

    try {
      const text = await this.extractTextFromPDF(pdfFile);
      this.pdfText = text;
      this.pdfProcessed = true;
      this.render();
      document.getElementById('pdfTextBox').textContent = text;
      this.addMessage('System', 'PDF processed successfully! You can now ask questions about it.', 'system');
    } catch (error) {
      alert('Error processing PDF. Please try again.');
    } finally {
      this.showLoading(false);
    }
  }

  resetApp() {
    this.pdfText = '';
    this.geminiKey = '';
    this.pdfProcessed = false;
    this.chatHistory = [];
    this.render();
  }

  async extractTextFromPDF(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const typedarray = new Uint8Array(e.target.result);
          const pdf = await pdfjsLib.getDocument({ data: typedarray }).promise;
          let fullText = '';
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');
            fullText += pageText + '\n';
          }
          resolve(fullText);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = (err) => {
        reject(err);
      };
      reader.readAsArrayBuffer(file);
    });
  }

  async askQuestion() {
    const question = document.getElementById('questionInput').value.trim();
    
    if (!question) {
      alert('Please enter a question');
      return;
    }

    if (!this.pdfText) {
      alert('Please process a PDF first');
      return;
    }

    this.addMessage('You', question, 'user');
    document.getElementById('questionInput').value = '';
    
    this.showLoading(true);

    try {
      const response = await this.getGeminiResponse(question);
      this.addMessage('AI', cleanGeminiResponse(response), 'ai');
    } catch (error) {
      let errorMessage = 'Error getting response. Please check your API key and try again.';
      
      if (error.message.includes('API request failed: 400')) {
        errorMessage = 'Invalid API key or request format. Please check your Gemini API key.';
      } else if (error.message.includes('API request failed: 403')) {
        errorMessage = 'API key is invalid or has insufficient permissions.';
      } else if (error.message.includes('API request failed: 429')) {
        errorMessage = 'Rate limit exceeded. Please wait a moment and try again.';
      } else if (error.message.includes('fetch')) {
        errorMessage = 'Network error. Please check your internet connection.';
      }
      
      this.addMessage('System', errorMessage, 'error');
    } finally {
      this.showLoading(false);
    }
  }

  async getGeminiResponse(question) {
    
    const prompt = `Based on the following PDF content, please answer this question: "${question}"

PDF Content:
${this.pdfText.substring(0, 8000)} // Limit content to avoid token limits

Please provide a clear and concise answer based only on the information in the PDF.`;

    const requestBody = {
      contents: [{
        parts: [{
          text: prompt
        }]
      }]
    };
    

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${this.geminiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API request failed: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      
      if (!data.candidates || !data.candidates[0] || !data.candidates[0].content || !data.candidates[0].content.parts || !data.candidates[0].content.parts[0]) {
        throw new Error('Unexpected API response structure');
      }
      
      const responseText = data.candidates[0].content.parts[0].text;
      return responseText;
      
    } catch (error) {
      throw error;
    }
  }

  addMessage(sender, message, type) {
    // Track chat history for export
    this.chatHistory.push({
      sender,
      message,
      type,
      timestamp: new Date().toISOString()
    });
    
    const chatHistory = document.getElementById('chatHistory');
    const messageDiv = document.createElement('div');
    const idx = chatHistory ? chatHistory.children.length : 0;
    let bgColor = 'bg-gray-800';
    let textColor = 'text-gray-100';
    let border = 'border border-gray-700';
    let align = 'self-start';
    if (type === 'user') {
      bgColor = 'bg-blue-900';
      align = 'self-end';
    } else if (type === 'ai') {
      bgColor = 'bg-green-900';
      align = 'self-start';
    } else if (type === 'error') {
      bgColor = 'bg-red-900';
      textColor = 'text-red-200';
      align = 'self-start';
    } else if (type === 'system') {
      bgColor = 'bg-gray-900';
      textColor = 'text-gray-400';
      align = 'self-center';
    }
    messageDiv.className = `p-4 rounded-xl ${bgColor} ${textColor} ${border} ${align} flex items-start gap-2 shadow`;
    if (type === 'ai') {
      messageDiv.innerHTML = `
        <div class="font-semibold text-sm mb-1">AI</div>
        <div id="aiAnswer-${idx}" class="flex-1">${message}</div>
        <button id="speakBtn-${idx}" data-idx="${idx}" class="ml-2 p-2 rounded-full hover:bg-gray-800 focus:outline-none transition-colors" title="Listen to answer" tabindex="0">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-5 h-5 text-blue-300"><path d="M7 4a3 3 0 0 1 6 0v6a3 3 0 1 1-6 0V4Z" /><path d="M5.5 9.643a.75.75 0 0 0-1.5 0V10c0 3.06 2.29 5.585 5.25 5.954V17.5h-1.5a.75.75 0 0 0 0 1.5h4.5a.75.75 0 0 0 0-1.5h-1.5v-1.546A6.001 6.001 0 0 0 16 10v-.357a.75.75 0 0 0-1.5 0V10a4.5 4.5 0 0 1-9 0v-.357Z" /></svg>
        </button>
      `;
    } else if (type === 'system') {
      messageDiv.innerHTML = `
        <div class="flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4 text-blue-400">
            <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h1.253a.75.75 0 00.736-.686L11.5 6.5a.75.75 0 00-1.5 0v3.5a.75.75 0 001.5 0z" clip-rule="evenodd" />
          </svg>
          <div class="flex-1">${message}</div>
        </div>
      `;
    } else {
      messageDiv.innerHTML = `
        <div class="font-semibold text-sm mb-1">${sender}</div>
        <div class="flex-1">${message}</div>
      `;
    }
    if (chatHistory) {
      chatHistory.appendChild(messageDiv);
      chatHistory.scrollTop = chatHistory.scrollHeight;
    }
  }

  toggleExportDropdown() {
    const dropdown = document.getElementById('exportDropdown');
    if (dropdown) {
      const isHidden = dropdown.classList.contains('hidden');
      dropdown.classList.toggle('hidden');
    } else {
    }
  }

  exportAsText() {
    if (this.chatHistory.length === 0) {
      alert('No chat history to export');
      return;
    }

    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    let content = `PDF Chat Export - ${timestamp}\n`;
    content += '='.repeat(50) + '\n\n';

    this.chatHistory.forEach((msg, index) => {
      if (msg.type !== 'system') {
        content += `${msg.sender} (${new Date(msg.timestamp).toLocaleString()}):\n`;
        content += `${msg.message}\n\n`;
      }
    });

    this.downloadFile(content, `pdf-chat-export-${timestamp}.txt`, 'text/plain');
    this.toggleExportDropdown();
  }

  exportAsMarkdown() {
    if (this.chatHistory.length === 0) {
      alert('No chat history to export');
      return;
    }

    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    let content = `# PDF Chat Export\n\n`;
    content += `**Generated:** ${new Date().toLocaleString()}\n\n`;
    content += `---\n\n`;

    this.chatHistory.forEach((msg, index) => {
      if (msg.type !== 'system') {
        const time = new Date(msg.timestamp).toLocaleString();
        if (msg.type === 'user') {
          content += `## Question (${time})\n\n`;
          content += `${msg.message}\n\n`;
        } else if (msg.type === 'ai') {
          content += `## Answer (${time})\n\n`;
          content += `${msg.message}\n\n`;
        } else if (msg.type === 'error') {
          content += `## Error (${time})\n\n`;
          content += `${msg.message}\n\n`;
        }
        content += `---\n\n`;
      }
    });

    this.downloadFile(content, `pdf-chat-export-${timestamp}.md`, 'text/markdown');
    this.toggleExportDropdown();
  }

  async exportSummary() {
    if (this.chatHistory.length === 0) {
      alert('No chat history to export');
      return;
    }

    // Filter only AI responses for summary
    const aiResponses = this.chatHistory.filter(msg => msg.type === 'ai');
    if (aiResponses.length === 0) {
      alert('No AI responses to summarize');
      return;
    }

    this.showLoading(true);
    try {
      const allResponses = aiResponses.map(msg => msg.message).join('\n\n');
      const prompt = `Create a comprehensive summary of the following AI responses from a PDF chat session. 
      Organize the information logically and highlight key insights, findings, and important points.
      
      AI Responses:
      ${allResponses}
      
      Please provide a well-structured summary that captures the main points and insights.`;

      const summary = await this.getGeminiResponse(prompt);
      
      const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
      let content = `# PDF Chat Summary\n\n`;
      content += `**Generated:** ${new Date().toLocaleString()}\n\n`;
      content += `**Total Questions:** ${this.chatHistory.filter(msg => msg.type === 'user').length}\n`;
      content += `**Total Responses:** ${aiResponses.length}\n\n`;
      content += `---\n\n`;
      content += summary;

      this.downloadFile(content, `pdf-chat-summary-${timestamp}.md`, 'text/markdown');
      this.toggleExportDropdown();
    } catch (error) {
      alert('Error generating summary. Please try again.');
    } finally {
      this.showLoading(false);
    }
  }

  async generateFlashcards() {
    if (!this.pdfText) {
      alert('Please process a PDF first');
      return;
    }

    this.showLoading(true);
    try {
      const prompt = `Based on the following PDF content, generate study flashcards. Extract key terms, concepts, definitions, and important information that would be useful for studying.

PDF Content:
${this.pdfText.substring(0, 8000)}

Please create flashcards in the following JSON format:
{
  "flashcards": [
    {
      "question": "What is [term/concept]?",
      "answer": "[Definition or explanation]"
    },
    {
      "question": "What are the main benefits of [concept]?",
      "answer": "[List of benefits]"
    },
    {
      "question": "How does [process/concept] work?",
      "answer": "[Step-by-step explanation]"
    }
  ]
}

Focus on:
- Key terminology and definitions
- Important concepts and their explanations
- Processes and how they work
- Benefits, advantages, or characteristics
- Historical facts or dates if relevant
- Formulas or equations if present

Create 10-20 high-quality flashcards that cover the most important content from the PDF. Make sure questions are clear and answers are comprehensive but concise.`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${this.geminiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }]
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API request failed: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      
      if (!data.candidates || !data.candidates[0] || !data.candidates[0].content || !data.candidates[0].content.parts || !data.candidates[0].content.parts[0]) {
        throw new Error('Unexpected API response structure');
      }
      
      const flashcardResponse = data.candidates[0].content.parts[0].text;
      
      // Try to parse JSON from the response
      let flashcards;
      try {
        // Extract JSON from the response (it might be wrapped in markdown code blocks)
        const jsonMatch = flashcardResponse.match(/```json\s*([\s\S]*?)\s*```/) || 
                         flashcardResponse.match(/```\s*([\s\S]*?)\s*```/) ||
                         flashcardResponse.match(/\{[\s\S]*\}/);
        
        if (jsonMatch) {
          flashcards = JSON.parse(jsonMatch[1] || jsonMatch[0]);
        } else {
          throw new Error('No valid JSON found in response');
        }
      } catch (parseError) {
        // Fallback: create a simple text format
        flashcards = {
          flashcards: [
            {
              question: "Flashcard generation completed",
              answer: "Please check the downloaded file for the generated flashcards."
            }
          ]
        };
      }

      // Generate multiple export formats
      const jsonContent = JSON.stringify(flashcards, null, 2);
      const csvContent = this.convertFlashcardsToCSV(flashcards.flashcards);
      const ankiContent = this.convertFlashcardsToAnki(flashcards.flashcards);
      
      // Download JSON format
      this.downloadFile(jsonContent, 'flashcards.json', 'application/json');
      
      // Download CSV format
      this.downloadFile(csvContent, 'flashcards.csv', 'text/csv');
      
      // Download Anki format
      this.downloadFile(ankiContent, 'flashcards-anki.txt', 'text/plain');
      
      this.toggleExportDropdown();
    } catch (error) {
      let errorMessage = 'Error generating flashcards. Please try again.';
      if (error.message.includes('API request failed: 400')) {
        errorMessage = 'Invalid API key or request format. Please check your Gemini API key.';
      } else if (error.message.includes('API request failed: 403')) {
        errorMessage = 'API key is invalid or has insufficient permissions.';
      } else if (error.message.includes('API request failed: 429')) {
        errorMessage = 'Rate limit exceeded. Please wait a moment and try again.';
      } else if (error.message.includes('fetch')) {
        errorMessage = 'Network error. Please check your internet connection.';
      }
      alert(errorMessage);
      console.error('Flashcard generation error:', error);
    } finally {
      this.showLoading(false);
    }
  }

  convertFlashcardsToCSV(flashcards) {
    let csv = 'Question,Answer\n';
    flashcards.forEach(card => {
      const question = `"${card.question.replace(/"/g, '""')}"`;
      const answer = `"${card.answer.replace(/"/g, '""')}"`;
      csv += `${question},${answer}\n`;
    });
    return csv;
  }

  convertFlashcardsToAnki(flashcards) {
    let anki = '';
    flashcards.forEach(card => {
      anki += `${card.question}\t${card.answer}\n`;
    });
    return anki;
  }

  downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    // Show success message
    this.addMessage('System', `Exported successfully as ${filename}`, 'system');
  }

  showLoading(show) {
    const loading = document.getElementById('loading');
    if (show) {
      loading.classList.remove('hidden');
    } else {
      loading.classList.add('hidden');
    }
  }
}

// Initialize the app
new PDFChatApp(); 

function cleanGeminiResponse(text) {
  if (!text) return '';
  let cleaned = text.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1');
  cleaned = cleaned.replace(/\n?\s*[-*•]\s+/g, '\n• ');
  cleaned = cleaned.replace(/`/g, '');
  cleaned = cleaned.replace(/\n{2,}/g, '\n');
  return cleaned.trim();
}