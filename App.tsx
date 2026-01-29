
import React, { useState, useRef, useEffect } from 'react';
import { analyzeFaceShape, generateHairstyleImage } from './services/geminiService';
import { AppState, Recommendation } from './types';
import { translations, Language } from './translations';
import { AGE_GROUPS, HAIRSTYLE_MODELS } from './constants';
import { Button } from './components/Button';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    language: null,
    ageGroup: null,
    step: 'language',
    originalImage: null,
    result: null,
    recommendations: [],
    generationProgress: 0,
    error: null,
    theme: 'light',
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const t = state.language ? translations[state.language] : translations.tr;

  // Dark Mode Sync
  useEffect(() => {
    if (state.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [state.theme]);

  const toggleTheme = () => {
    setState(prev => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  };

  const setLanguage = (lang: Language) => {
    setState(prev => ({ ...prev, language: lang, step: 'age' }));
  };

  const setAgeGroup = (age: string) => {
    setState(prev => ({ ...prev, ageGroup: age, step: 'upload' }));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setState(prev => ({ ...prev, originalImage: e.target?.result as string, error: null }));
      };
      reader.readAsDataURL(file);
    }
  };

  const startAnalysis = async () => {
    if (!state.originalImage || !state.ageGroup) return;
    
    setState(prev => ({ ...prev, step: 'analyzing', error: null, generationProgress: 0 }));
    
    try {
      const analysisResult = await analyzeFaceShape(state.originalImage);
      setState(prev => ({ ...prev, result: analysisResult }));

      const styleNames = HAIRSTYLE_MODELS[analysisResult.shape] || [];
      const generatedRecs: Recommendation[] = [];

      for (let i = 0; i < styleNames.length; i++) {
        try {
          const imageUrl = await generateHairstyleImage(
            styleNames[i], 
            analysisResult.shape, 
            state.ageGroup, 
            state.originalImage
          );
          generatedRecs.push({ name: styleNames[i], imageUrl });
          setState(prev => ({ 
            ...prev, 
            recommendations: [...generatedRecs],
            generationProgress: i + 1 
          }));
        } catch (imgErr: any) {
          console.error(`Failed to generate image for ${styleNames[i]}`, imgErr);
        }
      }

      setState(prev => ({ ...prev, step: 'result' }));
      setActiveIndex(0);
    } catch (err: any) {
      setState(prev => ({ 
        ...prev, 
        step: 'upload', 
        error: state.language === 'tr' ? "Analiz sırasında bir hata oluştu. Lütfen bağlantınızı kontrol edin." : "An error occurred during analysis. Please check your connection." 
      }));
    }
  };

  const reset = () => {
    setState(prev => ({
      ...prev,
      step: 'language',
      originalImage: null,
      result: null,
      recommendations: [],
      generationProgress: 0,
      error: null,
    }));
    setActiveIndex(0);
  };

  const scroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current && state.recommendations.length > 0) {
      const newIndex = direction === 'left' 
        ? Math.max(0, activeIndex - 1)
        : Math.min(state.recommendations.length - 1, activeIndex + 1);
      
      setActiveIndex(newIndex);
      
      const { clientWidth } = scrollContainerRef.current;
      scrollContainerRef.current.scrollTo({
        left: newIndex * clientWidth,
        behavior: 'smooth'
      });
    }
  };

  const renderLanguageStep = () => (
    <div className="flex flex-col items-center gap-10 animate-fade-in px-4 py-10">
      <div className="text-center space-y-4">
        <h2 className="text-3xl font-black text-slate-800 dark:text-slate-100">{translations.tr.selectLanguage}</h2>
        <p className="text-slate-500 dark:text-slate-400">Choose your preference to continue</p>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-xl">
        <button onClick={() => setLanguage('tr')} className="h-32 bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 border-2 border-slate-100 dark:border-slate-700 hover:border-indigo-500 rounded-3xl transition-all shadow-xl text-xl font-bold flex flex-col items-center justify-center gap-2 dark:text-white">
          <span className="text-4xl">🇹🇷</span>
          <span>Türkçe</span>
        </button>
        <button onClick={() => setLanguage('en')} className="h-32 bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 border-2 border-slate-100 dark:border-slate-700 hover:border-indigo-500 rounded-3xl transition-all shadow-xl text-xl font-bold flex flex-col items-center justify-center gap-2 dark:text-white">
          <span className="text-4xl">🇺🇸</span>
          <span>English</span>
        </button>
      </div>

      <div className="flex items-center gap-4 bg-slate-100 dark:bg-slate-800 p-2 rounded-2xl w-full max-w-sm">
        <button 
          onClick={() => setState(prev => ({...prev, theme: 'light'}))}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all ${state.theme === 'light' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500'}`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
          {t.themeLight}
        </button>
        <button 
          onClick={() => setState(prev => ({...prev, theme: 'dark'}))}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all ${state.theme === 'dark' ? 'bg-slate-700 text-indigo-400 shadow-md' : 'text-slate-500'}`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>
          {t.themeDark}
        </button>
      </div>
    </div>
  );

  const renderAgeStep = () => (
    <div className="flex flex-col items-center gap-6 animate-fade-in w-full max-w-2xl mx-auto px-4">
      <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-4 text-center">{t.selectAge}</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 w-full">
        {AGE_GROUPS.map(age => (
          <button key={age} onClick={() => setAgeGroup(age)} className="aspect-video bg-white dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 hover:border-indigo-500 rounded-2xl transition-all font-bold text-slate-700 dark:text-slate-200 shadow-sm hover:shadow-lg flex items-center justify-center text-lg">
            {(t.ageGroups as any)[age]}
          </button>
        ))}
      </div>
    </div>
  );

  const renderUploadStep = () => (
    <div className="flex flex-col items-center gap-8 animate-fade-in w-full max-w-lg mx-auto px-4">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">{t.uploadTitle}</h2>
        <p className="text-slate-500 dark:text-slate-400">{t.uploadDesc}</p>
      </div>

      <div onClick={() => !state.originalImage && fileInputRef.current?.click()} className={`w-full aspect-square rounded-[3rem] border-4 border-dashed transition-all flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-800 overflow-hidden cursor-pointer ${state.originalImage ? 'border-indigo-500' : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300'}`}>
        {state.originalImage ? (
          <img src={state.originalImage} className="w-full h-full object-cover rounded-[2rem]" alt="Preview" />
        ) : (
          <div className="text-center space-y-4">
            <div className="w-20 h-20 bg-indigo-50 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto text-indigo-400">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/></svg>
            </div>
            <p className="text-slate-400 dark:text-slate-500 font-bold text-lg">{t.btnUpload}</p>
          </div>
        )}
      </div>

      <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
      
      <div className="flex gap-4 w-full">
        {state.originalImage && (
          <Button variant="secondary" onClick={() => fileInputRef.current?.click()} className="flex-1 dark:bg-slate-800 dark:border-slate-700 dark:text-indigo-400">
            {t.btnUpload}
          </Button>
        )}
        <Button onClick={startAnalysis} disabled={!state.originalImage} className="flex-1 py-4 text-lg shadow-2xl">
          {t.btnAnalyze}
        </Button>
      </div>
      {state.error && <p className="text-rose-500 font-bold bg-rose-50 dark:bg-rose-900/20 px-4 py-2 rounded-lg">{state.error}</p>}
    </div>
  );

  const renderAnalyzingStep = () => {
    const total = 8;
    const progress = state.generationProgress;
    const percentage = (progress / total) * 100;

    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-10 animate-fade-in w-full max-w-md mx-auto px-4">
        <div className="relative">
          <div className="w-40 h-40 border-[16px] border-indigo-50 dark:border-slate-700 border-t-indigo-600 rounded-full animate-spin"></div>
          <div className="absolute inset-0 flex items-center justify-center">
             <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{progress === 0 ? "..." : `${progress}/${total}`}</span>
          </div>
        </div>
        
        <div className="text-center space-y-4 w-full">
          <div className="space-y-1">
            <p className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight">
              {progress === 0 ? t.analyzing : (state.language === 'tr' ? "Modern Stiller Hazırlanıyor" : "Crafting Modern Styles")}
            </p>
            <p className="text-slate-400 dark:text-slate-500 font-medium text-sm px-8">
              {progress === 0 
                ? "Identifying your unique facial structure..." 
                : `Generating 8 modern styles resembling you...`}
            </p>
          </div>
          {progress > 0 && (
            <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden shadow-inner">
              <div 
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 transition-all duration-700 ease-out shadow-[0_0_15px_rgba(79,70,229,0.3)]" 
                style={{ width: `${percentage}%` }}
              ></div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderResultStep = () => {
    if (!state.result || state.recommendations.length === 0) return null;
    const shapeKey = state.result.shape as keyof typeof t.shapes;
    
    return (
      <div className="space-y-12 animate-fade-in w-full max-w-4xl mx-auto px-4 pb-20">
        <div className="text-center">
          <p className="text-indigo-600 dark:text-indigo-400 font-bold uppercase tracking-[0.2em] text-sm mb-2">Personalized AI Lookbook</p>
          <h2 className="text-5xl font-black text-slate-800 dark:text-slate-100 mb-4 tracking-tighter">
            {t.resultTitle}: <span className="gradient-text">{(t.shapes as any)[shapeKey] || shapeKey}</span>
          </h2>
          <div className="h-2 w-40 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 mx-auto rounded-full shadow-lg"></div>
        </div>

        <div className="relative group max-w-sm mx-auto">
          <div className="absolute inset-y-0 -left-6 -right-6 flex items-center justify-between pointer-events-none z-20 sm:-left-16 sm:-right-16">
             <button 
                onClick={() => scroll('left')} 
                className={`w-12 h-12 sm:w-14 sm:h-14 bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl rounded-full shadow-2xl flex items-center justify-center text-slate-800 dark:text-slate-100 hover:bg-indigo-600 hover:text-white transition-all border border-slate-100 dark:border-slate-700 active:scale-90 pointer-events-auto ${activeIndex === 0 ? 'opacity-0 invisible' : 'opacity-100 visible'}`}
              >
                <svg className="w-6 h-6 sm:w-8 sm:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M15 19l-7-7 7-7"/></svg>
              </button>
              <button 
                onClick={() => scroll('right')} 
                className={`w-12 h-12 sm:w-14 sm:h-14 bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl rounded-full shadow-2xl flex items-center justify-center text-slate-800 dark:text-slate-100 hover:bg-indigo-600 hover:text-white transition-all border border-slate-100 dark:border-slate-700 active:scale-90 pointer-events-auto ${activeIndex === state.recommendations.length - 1 ? 'opacity-0 invisible' : 'opacity-100 visible'}`}
              >
                <svg className="w-6 h-6 sm:w-8 sm:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M9 5l7 7-7 7"/></svg>
              </button>
          </div>

          <div 
            ref={scrollContainerRef} 
            onScroll={() => {
              if (scrollContainerRef.current) {
                const { scrollLeft, clientWidth } = scrollContainerRef.current;
                const index = Math.round(scrollLeft / clientWidth);
                if (index !== activeIndex) setActiveIndex(index);
              }
            }} 
            className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar w-full"
          >
            {state.recommendations.map((rec, idx) => (
              <div key={idx} className="flex-shrink-0 w-full snap-center px-4">
                <div className="bg-white dark:bg-slate-800 rounded-[3rem] overflow-hidden shadow-[0_25px_60px_-15px_rgba(0,0,0,0.15)] border border-slate-50 dark:border-slate-700 transition-all duration-500">
                  <div className="aspect-[3/4] bg-slate-100 dark:bg-slate-900 overflow-hidden relative">
                    <img src={rec.imageUrl} alt={rec.name} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" />
                  </div>
                  <div className="p-8 text-center bg-white dark:bg-slate-800 border-t border-slate-50 dark:border-slate-700">
                    <div className="mb-3">
                      <span className="bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
                        AI Flash Stylist
                      </span>
                    </div>
                    <h4 className="font-black text-slate-900 dark:text-slate-100 text-2xl mb-2 tracking-tight uppercase leading-tight">{rec.name}</h4>
                    <p className="text-slate-400 dark:text-slate-500 text-sm font-bold uppercase tracking-[0.1em]">
                      {(t.ageGroups as any)[state.ageGroup as any]} Stylist Choice
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center gap-8">
          <div className="flex gap-4 flex-wrap justify-center max-w-[200px] sm:max-w-none">
            {state.recommendations.map((_, i) => (
              <div 
                key={i} 
                onClick={() => {
                   setActiveIndex(i);
                   scrollContainerRef.current?.scrollTo({ left: i * scrollContainerRef.current.clientWidth, behavior: 'smooth' });
                }} 
                className={`transition-all duration-500 rounded-full h-2.5 cursor-pointer ${activeIndex === i ? 'w-10 bg-indigo-600 shadow-[0_0_20px_rgba(79,70,229,0.4)]' : 'w-2.5 bg-slate-200 dark:bg-slate-700'}`}
              ></div>
            ))}
          </div>
          <Button onClick={reset} variant="secondary" className="px-16 py-5 rounded-[2rem] shadow-2xl border-slate-200 dark:bg-slate-800 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-black tracking-widest uppercase text-xs hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
            {t.reset}
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#FDFDFF] dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-20 font-sans selection:bg-indigo-100 overflow-x-hidden transition-colors duration-300">
      <header className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-slate-100 dark:border-slate-800 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-600 rounded-[1.2rem] flex items-center justify-center shadow-xl shadow-indigo-200">
              <span className="text-white font-black text-2xl italic tracking-tighter">FS</span>
            </div>
            <div className="hidden sm:block">
              <h1 className="text-xl font-black tracking-tighter gradient-text leading-none mb-1">{t.title}</h1>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] leading-none">AI Visage Stylist</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={toggleTheme}
              className="p-3 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 rounded-2xl text-slate-500 dark:text-slate-400 transition-all flex items-center gap-2 font-bold text-xs uppercase tracking-widest"
            >
              {state.theme === 'light' ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
              )}
            </button>
            {state.step !== 'language' && (
              <button onClick={reset} className="group p-3 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 rounded-2xl text-slate-400 hover:text-indigo-600 transition-all active:scale-90">
                <svg className="w-6 h-6 transition-transform group-hover:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto py-8 lg:py-16">
        {state.step === 'language' && renderLanguageStep()}
        {state.step === 'age' && renderAgeStep()}
        {state.step === 'upload' && renderUploadStep()}
        {state.step === 'analyzing' && renderAnalyzingStep()}
        {state.step === 'result' && renderResultStep()}
      </main>

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .animate-fade-in { animation: fadeIn 0.8s cubic-bezier(0.16, 1, 0.3, 1); }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(40px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .gradient-text {
          background: linear-gradient(135deg, #4f46e5 0%, #a855f7 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .dark .gradient-text {
          background: linear-gradient(135deg, #818cf8 0%, #c084fc 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
      `}</style>
    </div>
  );
};

export default App;
