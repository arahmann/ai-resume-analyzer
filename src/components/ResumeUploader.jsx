// src/components/ResumeUploader.jsx
import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import * as pdfjsLib from 'pdfjs-dist';

// Set PDF.js worker (points to the file in /public/)
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

export default function ResumeUploader({ onTextExtracted }) {
  const [resumeData, setResumeData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const extractTextFromPDF = async (file) => {
    setLoading(true);
    setError(null);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const pageText = content.items.map(item => item.str).join(' ');
        fullText += pageText + '\n\n';
      }

      const cleanedText = fullText.trim();
      return cleanedText;
    } catch (err) {
      console.error('PDF extraction failed:', err);
      throw new Error('Could not extract text from this PDF. Please try a different file.');
    } finally {
      setLoading(false);
    }
  };

  const onDrop = useCallback(async (acceptedFiles) => {
    setError(null);

    if (acceptedFiles.length === 0) return;

    const file = acceptedFiles[0];

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF files are supported.');
      return;
    }

    try {
      const text = await extractTextFromPDF(file);

      setResumeData({
        fileName: file.name,
        rawText: text
      });

      // Send extracted text to parent component (App)
      if (typeof onTextExtracted === 'function') {
        onTextExtracted(text);
      }
    } catch (err) {
      setError(err.message);
    }
  }, [onTextExtracted]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1
  });

  return (
    <div className="w-full">
      {!resumeData ? (
        <div
          {...getRootProps()}
          className={`
            border-2 border-dashed rounded-xl p-12 md:p-16 text-center cursor-pointer transition-all duration-200
            ${isDragActive 
              ? 'border-indigo-600 bg-indigo-50 shadow-lg' 
              : 'border-gray-300 hover:border-indigo-500 hover:bg-gray-50'}
          `}
        >
          <input {...getInputProps()} />
          
          <div className="mx-auto w-20 h-20 mb-6 text-indigo-600">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-3">
            {isDragActive ? 'Drop PDF here...' : 'Upload Your Resume (PDF)'}
          </h2>

          <p className="text-gray-600 mb-2">
            Drag & drop or click to browse
          </p>
          <p className="text-sm text-gray-500">
            PDF only • Max 10MB recommended
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-lg p-6 md:p-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div className="flex items-center gap-4">
              <svg className="w-10 h-10 text-green-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <h3 className="text-xl font-bold text-gray-900">{resumeData.fileName}</h3>
                <p className="text-sm text-gray-600">Text extracted successfully</p>
              </div>
            </div>

            <button
              onClick={() => setResumeData(null)}
              className="text-indigo-600 hover:text-indigo-800 font-medium px-4 py-2 rounded-lg hover:bg-indigo-50 transition"
            >
              Upload another
            </button>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-5 max-h-80 overflow-y-auto">
            <pre className="whitespace-pre-wrap text-sm text-gray-800 font-mono leading-relaxed">
              {resumeData.rawText || 'No readable text found in this PDF.'}
            </pre>
          </div>

          {loading && (
            <p className="text-center mt-6 text-indigo-600 font-medium">
              Extracting text...
            </p>
          )}
        </div>
      )}

      {error && (
        <div className="mt-8 p-5 bg-red-50 border border-red-200 rounded-xl text-red-700 flex items-start gap-3">
          <svg className="w-6 h-6 mt-1 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}