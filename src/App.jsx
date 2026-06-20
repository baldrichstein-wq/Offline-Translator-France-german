import { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowRightLeft, Loader2, Sparkles, ShieldCheck } from 'lucide-react';
import './App.css';

function App() {
  const [sourceLang, setSourceLang] = useState('de');
  const [targetLang, setTargetLang] = useState('fr');
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [progress, setProgress] = useState(null); // { file, progress, status }

  // We use a reference to the worker so we can send/receive messages
  const worker = useRef(null);

  // Initialize the worker on component mount
  useEffect(() => {
    if (!worker.current) {
      // Create the worker
      worker.current = new Worker(new URL('./worker.js', import.meta.url), {
        type: 'module'
      });

      // Attach a callback to handle messages from the worker
      const onMessageReceived = (e) => {
        switch (e.data.status) {
          case 'initiate':
            setProgress({ file: e.data.file, progress: 0, status: 'Lade KI-Modell...' });
            break;
          case 'progress':
            setProgress({ file: e.data.file, progress: e.data.progress, status: `Lade ${e.data.file}...` });
            break;
          case 'done':
            setProgress(null);
            break;
          case 'ready':
            setProgress(null);
            break;
          case 'complete':
            setIsTranslating(false);
            setProgress(null);
            if (e.data.output && e.data.output[0]) {
              setOutputText(e.data.output[0].translation_text);
            }
            break;
          case 'error':
            setIsTranslating(false);
            setProgress(null);
            setOutputText('Fehler bei der Übersetzung: ' + e.data.error);
            break;
        }
      };

      worker.current.addEventListener('message', onMessageReceived);
    }

    return () => {
      // Cleanup
      if (worker.current) {
        worker.current.terminate();
        worker.current = null;
      }
    };
  }, []);

  const handleTranslate = useCallback(() => {
    if (!inputText.trim()) return;
    setIsTranslating(true);
    worker.current.postMessage({
      text: inputText,
      source: sourceLang,
      target: targetLang
    });
  }, [inputText, sourceLang, targetLang]);

  const handleSwapLanguages = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setInputText(outputText);
    setOutputText('');
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-content">
          <div className="logo-container">
            <Sparkles className="logo-icon" />
            <h1>Volltext-Übersetzer</h1>
          </div>
          <div className="privacy-badge">
            <ShieldCheck size={16} />
            <span>Offline & Privat</span>
          </div>
        </div>
        <p className="subtitle">Blitzschnelle Übersetzung zwischen Deutsch und Französisch. Komplett lokal auf deinem Gerät.</p>
      </header>

      <main className="main-content">
        {progress && (
          <div className="progress-container">
            <div className="progress-header">
              <span className="progress-text">{progress.status}</span>
              <span className="progress-percentage">{Math.round(progress.progress || 0)}%</span>
            </div>
            <div className="progress-bar-bg">
              <div 
                className="progress-bar-fill" 
                style={{ width: `${Math.max(progress.progress || 0, 1)}%` }}
              ></div>
            </div>
            <p className="progress-detail">Beim ersten Start müssen die Übersetzungsmodelle heruntergeladen werden. Danach funktioniert alles offline!</p>
          </div>
        )}

        <div className="translation-grid">
          {/* Source Text Area */}
          <div className="text-panel">
            <div className="panel-header">
              <span className="lang-label">{sourceLang === 'de' ? 'Deutsch' : 'Französisch'}</span>
            </div>
            <textarea
              className="translation-input"
              placeholder="Text hier eingeben..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
          </div>

          {/* Swap Button */}
          <div className="swap-container">
            <button className="swap-button" onClick={handleSwapLanguages} title="Sprachen tauschen">
              <ArrowRightLeft size={20} />
            </button>
          </div>

          {/* Target Text Area */}
          <div className="text-panel target-panel">
            <div className="panel-header">
              <span className="lang-label">{targetLang === 'fr' ? 'Französisch' : 'Deutsch'}</span>
            </div>
            <textarea
              className="translation-output"
              placeholder="Übersetzung erscheint hier..."
              value={outputText}
              readOnly
            />
          </div>
        </div>

        <div className="action-container">
          <button 
            className="translate-button" 
            onClick={handleTranslate}
            disabled={isTranslating || !inputText.trim()}
          >
            {isTranslating ? (
              <>
                <Loader2 className="spinner" size={20} />
                Übersetze...
              </>
            ) : (
              'Jetzt Übersetzen'
            )}
          </button>
        </div>
      </main>
    </div>
  );
}

export default App;
