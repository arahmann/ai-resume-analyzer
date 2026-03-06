// src/App.jsx
import { useState } from 'react';
import axios from 'axios';
import { Loader2, RefreshCw, CheckCircle } from 'lucide-react';
import ResumeUploader from './components/ResumeUploader.jsx';
import AIChatbot from './components/AIChatbot.jsx';

function App() {
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [atsScore, setAtsScore] = useState(null);
  const [matchedKeywords, setMatchedKeywords] = useState([]);
  const [missingKeywords, setMissingKeywords] = useState([]);
  const [aiFeedback, setAiFeedback] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);

  const resetApp = () => {
    setResumeText('');
    setJobDescription('');
    setAtsScore(null);
    setMatchedKeywords([]);
    setMissingKeywords([]);
    setAiFeedback('');
    setAiError(null);
    setShowSuccess(false);
  };

  const calculateATS = () => {
    if (!resumeText || !jobDescription.trim()) return;

    const stopWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'this', 'that', 'these', 'those'
    ]);

    const cleanText = (text) =>
      text
        .toLowerCase()
        .replace(/[^\w\s]/g, ' ')
        .split(/\s+/)
        .filter((word) => word.length > 2 && !stopWords.has(word));

    const resumeWords = new Set(cleanText(resumeText));
    const jdWords = cleanText(jobDescription);

    const matched = jdWords.filter((word) => resumeWords.has(word));
    const missing = jdWords.filter((word) => !resumeWords.has(word));

    const score = jdWords.length > 0 ? Math.round((matched.length / jdWords.length) * 100) : 0;

    setMatchedKeywords([...new Set(matched)]);
    setMissingKeywords([...new Set(missing)]);
    setAtsScore(score);

    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const getAIFeedback = async () => {
    if (!resumeText || !jobDescription.trim()) return;

    setLoadingAI(true);
    setAiError(null);
    setAiFeedback('');

    try {
      const apiKey = import.meta.env.VITE_GROQ_API_KEY;
      if (!apiKey) throw new Error('Groq API key missing.');

      const response = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'system',
              content:
                'You are an expert ATS resume optimizer and career coach. Give concise, actionable feedback to improve the resume for the given job description. Focus on: missing keywords, structure, achievements, formatting tips, and how to beat ATS filters. Use bullet points. Keep under 400 words.',
            },
            {
              role: 'user',
              content: `Job Description:\n${jobDescription}\n\nResume Text:\n${resumeText}\n\nGive personalized improvement suggestions for this resume.`,
            },
          ],
          temperature: 0.7,
          max_tokens: 800,
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      setAiFeedback(response.data.choices[0].message.content);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (err) {
      setAiError(err.message || 'Failed to get suggestions.');
    } finally {
      setLoadingAI(false);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-white to-indigo-50/30 flex flex-col">
      {/* Header */}
      <header className="bg-linear-to-r from-indigo-600 to-indigo-800 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">AI Resume Analyzer</h1>
          <p className="mt-3 text-xl text-indigo-100">Optimize your resume for ATS + AI coaching</p>
        </div>
      </header>

      {/* Main Content with Chat Sidebar */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left / Main Area - Scrollable */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-5xl mx-auto space-y-10">
            {/* Controls Grid */}
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Resume Upload */}
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                  <div className="bg-green-100 p-2 rounded-full">
                    <CheckCircle className="text-green-600" size={24} />
                  </div>
                  Upload Resume (PDF)
                </h2>
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                  <ResumeUploader onTextExtracted={setResumeText} />
                </div>
                {resumeText && (
                  <p className="text-sm text-green-700 font-medium">
                    ✓ Text extracted ({resumeText.length.toLocaleString()} characters)
                  </p>
                )}
              </div>

              {/* Job Description */}
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                  <div className="bg-indigo-100 p-2 rounded-full">
                    <CheckCircle className="text-indigo-600" size={24} />
                  </div>
                  Job Description
                </h2>
                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the full job description here..."
                  className="w-full h-64 p-5 border border-gray-300 rounded-2xl focus:ring-2 focus:ring-indigo-500 shadow-sm resize-none text-gray-700"
                />

                <div className="flex flex-col sm:flex-row gap-4">
                  <button
                    onClick={calculateATS}
                    disabled={!resumeText || !jobDescription.trim() || loadingAI}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-4 px-6 rounded-xl shadow transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loadingAI && <Loader2 className="animate-spin" size={20} />}
                    Calculate ATS Score
                  </button>

                  <button
                    onClick={getAIFeedback}
                    disabled={!resumeText || !jobDescription.trim() || loadingAI}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-4 px-6 rounded-xl shadow transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loadingAI && <Loader2 className="animate-spin" size={20} />}
                    Get AI Suggestions
                  </button>
                </div>

                <button
                  onClick={resetApp}
                  className="text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-2 mx-auto"
                >
                  <RefreshCw size={18} /> Reset
                </button>
              </div>
            </div>

            {/* Results */}
            {(atsScore !== null || aiFeedback || aiError) && (
              <div className="grid lg:grid-cols-2 gap-8">
                {atsScore !== null && (
                  <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200">
                    <h3 className="text-3xl font-bold text-center mb-6">
                      ATS Score: <span className={atsScore >= 80 ? 'text-green-600' : atsScore >= 60 ? 'text-amber-600' : 'text-red-600'}>{atsScore}%</span>
                    </h3>
                    <div className="w-full bg-gray-200 rounded-full h-5 mb-6 overflow-hidden">
                      <div
                        className={`h-full ${atsScore >= 80 ? 'bg-green-500' : atsScore >= 60 ? 'bg-amber-500' : 'bg-red-500'}`}
                        style={{ width: `${atsScore}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-6 text-sm">
                      <div>
                        <p className="font-semibold text-green-700">Matched</p>
                        {matchedKeywords.join(', ') || 'None'}
                      </div>
                      <div>
                        <p className="font-semibold text-red-700">Missing</p>
                        {missingKeywords.join(', ') || 'None!'}
                      </div>
                    </div>
                  </div>
                )}

                {aiFeedback && (
                  <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200">
                    <h3 className="text-3xl font-bold mb-6 text-indigo-700">AI Suggestions</h3>
                    <div className="prose prose-indigo max-w-none">
                      {aiFeedback.split('\n').map((line, i) => line.trim() ? <p key={i}>{line}</p> : null)}
                    </div>
                  </div>
                )}
              </div>
            )}

            {aiError && (
              <div className="mt-8 p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700 max-w-3xl mx-auto text-center">
                {aiError}
              </div>
            )}
          </div>
        </main>

        {/* Right Sidebar - Fixed AI Chatbot (VS Code style) */}
        <aside className="lg:flex hidden w-96 border-l border-gray-200 bg-white shadow-2xl overflow-hidden flex-col">
          <div className="bg-linear-to-r from-gray-800 to-gray-900 text-white px-5 py-4 flex items-center justify-between">
            <h3 className="font-semibold text-lg">AI Resume Coach</h3>
            <span className="text-xs opacity-80">Powered by Groq</span>
          </div>

          <div className="flex-1 overflow-hidden">
            <AIChatbot resumeText={resumeText} jobDescription={jobDescription} />
          </div>
        </aside>
      </div>

      {/* Mobile Chat Fallback (bottom sheet or button) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
        {resumeText && (
          <div className="p-4">
            <button
              onClick={() => document.getElementById('mobile-chat-modal').showModal()}
              className="w-full bg-indigo-600 text-white py-4 rounded-xl font-semibold hover:bg-indigo-700 transition"
            >
              Open AI Coach Chat
            </button>
          </div>
        )}
      </div>

      {/* Mobile Chat Modal */}
      <dialog id="mobile-chat-modal" className="modal">
        <div className="modal-box max-w-full h-[90vh] p-0 rounded-none">
          <div className="flex justify-between items-center p-4 bg-indigo-700 text-white">
            <h3 className="font-bold text-lg">AI Resume Coach</h3>
            <button onClick={() => document.getElementById('mobile-chat-modal').close()} className="btn btn-sm btn-circle">
              ✕
            </button>
          </div>
          <AIChatbot resumeText={resumeText} jobDescription={jobDescription} />
        </div>
      </dialog>

      {/* Toast */}
      {showSuccess && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-green-600 text-white px-8 py-4 rounded-full shadow-2xl flex items-center gap-3 z-50">
          <CheckCircle size={24} /> Success!
        </div>
      )}
    </div>
  );
}

export default App;