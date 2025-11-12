
import React, { useState, useCallback, useEffect } from 'react';
import { UrlInputForm } from './components/UrlInputForm';
import { ResultDisplay } from './components/ResultDisplay';
import { HistoryList } from './components/HistoryList';
import { NewsFeed } from './components/NewsFeed';
import { ImageAnalysis } from './components/ImageAnalysis';
import { checkLinkSafety, getCybersecurityNews } from './services/geminiService';
import { AnalysisResult, HistoryItem, NewsItem } from './types';
import { ShieldCheckIcon } from './components/icons';

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [urlToRecheck, setUrlToRecheck] = useState<string>('');
  const [scannedUrl, setScannedUrl] = useState<string | null>(null);

  const [news, setNews] = useState<NewsItem[]>([]);
  const [isNewsLoading, setIsNewsLoading] = useState<boolean>(true);
  const [newsError, setNewsError] = useState<string | null>(null);
  
  const [activeTab, setActiveTab] = useState<'news' | 'search' | 'image'>('news');

  useEffect(() => {
    try {
      const storedHistory = localStorage.getItem('scanHistory');
      if (storedHistory) {
        setHistory(JSON.parse(storedHistory));
      }
    } catch (error) {
      console.error('Failed to load history from localStorage', error);
      setHistory([]);
    }

    const fetchNews = async () => {
      try {
        setIsNewsLoading(true);
        setNewsError(null);
        const newsItems = await getCybersecurityNews();
        setNews(newsItems);
      } catch (e) {
        console.error(e);
        const errorMessage = e instanceof Error ? e.message : 'An unexpected error occurred.';
        setNewsError(`Failed to fetch cybersecurity news. ${errorMessage}`);
      } finally {
        setIsNewsLoading(false);
      }
    };

    fetchNews();
  }, []);

  const handleCheckUrl = useCallback(async (url: string) => {
    if (!url) {
      setError('Please enter a URL.');
      return;
    }
    
    setIsLoading(true);
    setResult(null);
    setError(null);
    setScannedUrl(null);
    setUrlToRecheck(''); // Clear recheck URL after submit

    try {
      const analysisResult = await checkLinkSafety(url);
      setResult(analysisResult);
      setScannedUrl(url);

      setHistory(prevHistory => {
        const newHistoryItem: HistoryItem = {
          timestamp: Date.now(),
          url,
          result: analysisResult,
        };
        const updatedHistory = [newHistoryItem, ...prevHistory.filter(item => item.url !== url)].slice(0, 20);
        localStorage.setItem('scanHistory', JSON.stringify(updatedHistory));
        return updatedHistory;
      });

    } catch (e) {
      console.error(e);
      const errorMessage = e instanceof Error ? e.message : 'An unexpected error occurred. Please try again.';
      setError(`Failed to analyze URL. ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleClearHistory = () => {
    setHistory([]);
    localStorage.removeItem('scanHistory');
  };

  const handleRecheck = (historyUrl: string) => {
    setActiveTab('search');
    setUrlToRecheck(historyUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  
  const TabButton: React.FC<{tabName: 'news' | 'search' | 'image'; label: string}> = ({ tabName, label }) => (
    <button
      onClick={() => setActiveTab(tabName)}
      className={`w-1/3 py-3 text-center text-sm font-semibold transition-colors duration-300 focus:outline-none ${
        activeTab === tabName
          ? 'text-cyan-400 border-b-2 border-cyan-400'
          : 'text-gray-400 hover:text-white border-b-2 border-gray-700'
      }`}
      aria-pressed={activeTab === tabName}
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col items-center p-4 font-sans">
      <div className="w-full max-w-md mx-auto my-8">
        <header className="text-center mb-8 flex justify-center items-center gap-3">
            <ShieldCheckIcon className="w-10 h-10 text-cyan-400" />
            <h1 className="text-4xl font-bold text-white tracking-tight">
                CyberLink <span className="text-cyan-400">Guardian</span>
            </h1>
        </header>

        <div className="flex w-full mb-6">
          <TabButton tabName="news" label="Cybersecurity News" />
          <TabButton tabName="search" label="Scan Link" />
          <TabButton tabName="image" label="Scan Image" />
        </div>

        <div key={activeTab} className="animate-pop-in">
          {activeTab === 'news' && (
             <NewsFeed news={news} isLoading={isNewsLoading} error={newsError} />
          )}

          {activeTab === 'search' && (
            <>
              <main className="bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-2xl shadow-cyan-500/10 p-6 border border-gray-700">
                <UrlInputForm onSubmit={handleCheckUrl} isLoading={isLoading} initialUrl={urlToRecheck} />
                <div className="mt-6">
                  <ResultDisplay isLoading={isLoading} result={result} error={error} url={scannedUrl} />
                </div>
              </main>
              <HistoryList history={history} onClear={handleClearHistory} onRecheck={handleRecheck} />
            </>
          )}

          {activeTab === 'image' && (
            <ImageAnalysis />
          )}
        </div>
        
      </div>
    </div>
  );
};

export default App;
