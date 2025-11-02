# Chat with PDF

A simple web application that allows you to upload a PDF file and ask questions about its content using Google's Gemini AI.

## Features

- 📄 Upload and process PDF files
- 🤖 Ask questions about PDF content using Gemini AI
- 💬 Real-time chat interface
- 🎨 Modern UI with Tailwind CSS
- ⚡ Fast and responsive design

## Prerequisites

- Node.js v22.14.0 or higher
- A Gemini API key from Google AI Studio

## Setup

1. **Clone or download this project**

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Get a Gemini API key**
   - Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Create a new API key
   - Copy the key for use in the application

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   - Navigate to `http://localhost:3000`
   - The application will be ready to use

## Usage

1. **Enter your Gemini API key**
   - Paste your API key in the designated field
   - The key is stored locally and not sent to any server

2. **Upload a PDF file**
   - Click "Choose File" and select your PDF
   - Click "Process PDF" to extract the text content

3. **Ask questions**
   - Once the PDF is processed, you can start asking questions
   - Type your question and press Enter or click "Ask"
   - The AI will respond based on the PDF content

## How it works

- The application uses the browser's FileReader API to read PDF files
- Text extraction is performed client-side for privacy
- Questions are sent to Gemini AI with the PDF content as context
- Responses are displayed in a chat-like interface

## Security

- Your Gemini API key is stored only in your browser's memory
- PDF processing happens entirely in your browser
- No files or API keys are uploaded to any server

## Troubleshooting

- **"Error processing PDF"**: Make sure you've selected a valid PDF file
- **"Error getting response"**: Check that your Gemini API key is correct and has sufficient quota
- **Slow responses**: Large PDFs may take longer to process

## Technologies Used

- **Frontend**: Vanilla JavaScript, Vite, Tailwind CSS
- **PDF Processing**: Browser-based text extraction
- **AI**: Google Gemini API
- **Styling**: Tailwind CSS for modern, responsive design

## License

This project is open source and available under the MIT License. 