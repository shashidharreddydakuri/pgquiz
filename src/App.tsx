import React, { useState, useEffect } from 'react';
import type { Quiz, Player } from './types/quiz';
import { getDbAdapter } from './firebase/dbAdapter';
import QuizCreator from './components/QuizCreator';
import HostLobby from './components/HostLobby';
import HostGameplay from './components/HostGameplay';
import PlayerJoin from './components/PlayerJoin';
import PlayerLobby from './components/PlayerLobby';
import PlayerGameplay from './components/PlayerGameplay';
import Scoreboard from './components/Scoreboard';
import ReportExport from './components/ReportExport';
import { Play, Settings, Database, Server, Sparkles } from 'lucide-react';

type Screen = 
  | 'menu' 
  | 'create' 
  | 'host-lobby' 
  | 'host-gameplay' 
  | 'host-scoreboard' 
  | 'host-podium' 
  | 'host-report' 
  | 'join' 
  | 'player-lobby' 
  | 'player-gameplay';

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [sessionPin, setSessionPin] = useState('');
  
  // Player state
  const [playerId, setPlayerId] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [playerAvatar, setPlayerAvatar] = useState('');
  const [joinPin, setJoinPin] = useState('');

  // Leaderboard lists
  const [scoreboardPlayers, setScoreboardPlayers] = useState<Player[]>([]);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);

  // Firebase Config panel state
  const [showSettings, setShowSettings] = useState(false);
  const [firebaseConfig, setFirebaseConfig] = useState({
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: ''
  });
  const [isFirebaseConnected, setIsFirebaseConnected] = useState(false);

  // 1. Check for QR Code join parameters or Firebase configuration on mount
  useEffect(() => {
    // Check URL query parameters
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode');
    const pin = params.get('pin');

    if (mode === 'join' && pin) {
      setScreen('join');
      setJoinPin(pin);
    }

    // Check localStorage Firebase Configuration status
    const stored = localStorage.getItem('pgquiz_firebase_config');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.apiKey && parsed.projectId) {
          setFirebaseConfig(parsed);
          setIsFirebaseConnected(true);
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Automatically sync activeQuiz for players when they are in lobby or gameplay
  useEffect(() => {
    if (!sessionPin || (screen !== 'player-lobby' && screen !== 'player-gameplay')) return;

    const db = getDbAdapter();
    const unsubscribe = db.subscribeToSession(sessionPin, (session) => {
      if (session && session.quiz) {
        setActiveQuiz(session.quiz);
      }
    });

    return () => unsubscribe();
  }, [sessionPin, screen]);

  // Handle Firebase configuration save
  const handleSaveFirebaseConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (firebaseConfig.apiKey && firebaseConfig.projectId) {
      localStorage.setItem('pgquiz_firebase_config', JSON.stringify(firebaseConfig));
      setIsFirebaseConnected(true);
      setShowSettings(false);
      // Force reload to reinitialize dbAdapter
      window.location.reload();
    } else {
      alert("API Key and Project ID are required to connect.");
    }
  };

  // Clear Firebase settings
  const handleDisconnectFirebase = () => {
    if (confirm("Disconnect from live Firebase database? The application will fall back to local Sandbox Mode.")) {
      localStorage.removeItem('pgquiz_firebase_config');
      setFirebaseConfig({
        apiKey: '',
        authDomain: '',
        projectId: '',
        storageBucket: '',
        messagingSenderId: '',
        appId: ''
      });
      setIsFirebaseConnected(false);
      setShowSettings(false);
      window.location.reload();
    }
  };

  // 2. HOST ACTIONS
  const handleHostQuiz = async (quiz: Quiz) => {
    setActiveQuiz(quiz);
    
    // Generate a random 6-digit room PIN
    const generatedPin = Math.floor(100000 + Math.random() * 90000).toString();
    setSessionPin(generatedPin);

    // Write session details to database
    const db = getDbAdapter();
    await db.createSession(generatedPin, quiz);

    setScreen('host-lobby');
  };

  const handleStartHostQuiz = () => {
    setScreen('host-gameplay');
  };

  const handleShowScoreboard = (playersList: Player[], currentIndex: number) => {
    setScoreboardPlayers(playersList);
    setActiveQuestionIndex(currentIndex);
    setScreen('host-scoreboard');
  };

  const handleNextQuestion = async () => {
    if (!activeQuiz || !sessionPin) return;
    
    const db = getDbAdapter();
    const nextIdx = activeQuestionIndex + 1;
    await db.nextQuestion(sessionPin, nextIdx);
    setScreen('host-gameplay');
  };

  const handleQuizFinished = (playersList: Player[]) => {
    setScoreboardPlayers(playersList);
    setScreen('host-podium');
  };

  const handleExitToMenu = async () => {
    if (sessionPin) {
      const db = getDbAdapter();
      await db.endSession(sessionPin);
    }
    setScreen('menu');
    setActiveQuiz(null);
    setSessionPin('');
  };

  // 3. PLAYER ACTIONS
  const handleJoinedSession = (pin: string, pId: string, pName: string, pAvatar: string) => {
    setPlayerId(pId);
    setPlayerName(pName);
    setPlayerAvatar(pAvatar);
    setSessionPin(pin);
    setScreen('player-lobby');
  };

  const handlePlayerGameStarted = () => {
    setScreen('player-gameplay');
  };

  const handleExitPlayerMode = () => {
    // Reset query parameters to clean URL
    window.history.pushState({}, document.title, window.location.pathname);
    setScreen('menu');
    setPlayerId('');
    setPlayerName('');
    setPlayerAvatar('');
    setSessionPin('');
  };

  return (
    <div className="app-container" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      
      {/* 🟢 Screen: Menu (Landing Main Panel) */}
      {screen === 'menu' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
          
          {/* Neon Hero Logo */}
          <div style={{ textAlign: 'center', marginBottom: '48px' }} className="animate-float">
            <div style={{ display: 'inline-flex', padding: '6px 16px', borderRadius: '20px', background: 'rgba(139, 92, 246, 0.1)', border: '1px solid rgba(139, 92, 246, 0.25)', gap: '6px', alignItems: 'center', fontSize: '0.85rem', color: 'var(--accent-purple)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
              <Sparkles size={14} /> Multi-device QuizStyle Game
            </div>
            <h1 style={{ 
              fontSize: '5rem', 
              fontWeight: 900, 
              background: 'linear-gradient(135deg, var(--accent-cyan) 0%, var(--accent-purple) 50%, var(--accent-pink) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              margin: 0,
              letterSpacing: '-3px',
              textShadow: '0 0 40px rgba(139, 92, 246, 0.15)'
            }}>
              pgquiz
            </h1>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '1.2rem', marginTop: '6px', maxWidth: '440px', lineHeight: '1.4' }}>
              Host beautiful live quiz games. Players scan a QR code on their phones to play instantly for free.
            </p>
          </div>

          {/* Action Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', width: '100%', maxWidth: '640px', marginBottom: '40px' }}>
            
            {/* Host card */}
            <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: '1px solid var(--glass-border)' }}>
              <div>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(139, 92, 246, 0.12)', color: 'var(--accent-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
                  <Play size={24} />
                </div>
                <h3 style={{ fontSize: '1.5rem', marginBottom: '8px', textAlign: 'left' }}>Host a Quiz</h3>
                <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', textAlign: 'left', lineHeight: '1.4' }}>
                  Create customized trivia questions or launch preloaded quizzes on a big screen.
                </p>
              </div>
              <button className="btn btn-primary" style={{ marginTop: '24px', width: '100%' }} onClick={() => setScreen('create')}>
                Create & Host
              </button>
            </div>

            {/* Player card */}
            <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: '1px solid var(--glass-border)' }}>
              <div>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(6, 182, 212, 0.12)', color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
                  <Server size={24} />
                </div>
                <h3 style={{ fontSize: '1.5rem', marginBottom: '8px', textAlign: 'left' }}>Join a Game</h3>
                <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', textAlign: 'left', lineHeight: '1.4' }}>
                  Enter a unique 6-digit Game PIN to sync your phone and submit fast answers.
                </p>
              </div>
              <button className="btn btn-secondary" style={{ marginTop: '24px', width: '100%', background: 'rgba(255, 255, 255, 0.05)' }} onClick={() => setScreen('join')}>
                Join Lobby
              </button>
            </div>

          </div>

          {/* Database mode bar footer */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>
              {isFirebaseConnected ? (
                <>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-opt-green)', boxShadow: '0 0 10px var(--color-opt-green)' }} />
                  <span>Production Live: <strong>{firebaseConfig.projectId}</strong></span>
                </>
              ) : (
                <>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-cyan)', boxShadow: '0 0 10px var(--accent-cyan)' }} />
                  <span>Sandbox Mode: <strong>Local tab-to-tab sync active</strong></span>
                </>
              )}
            </div>
            
            <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem', borderRadius: '8px', background: 'rgba(255,255,255,0.03)' }} onClick={() => setShowSettings(true)}>
              <Settings size={14} /> Configure Database
            </button>
          </div>

        </div>
      )}

      {/* Settings Modal (Firebase connection panel) */}
      {showSettings && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', justifyContent: 'center', alignItems: 'center', background: 'rgba(0,0,0,0.8)' }}>
          <div className="glass-panel" style={{ padding: '32px', maxWidth: '480px', width: '100%', margin: '20px', boxShadow: 'var(--shadow-glow)' }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Database size={22} style={{ color: 'var(--accent-purple)' }} /> Database Settings
            </h2>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', marginBottom: '24px', lineHeight: '1.4' }}>
              By default, pgquiz runs in <strong>Sandbox Mode</strong>. To connect your host laptop and player phones together globally, create a free project at <a href="https://console.firebase.google.com/" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-cyan)', textDecoration: 'underline' }}>console.firebase.google.com</a> and paste the web app config below.
            </p>

            <form onSubmit={handleSaveFirebaseConfig} style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'left' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>Project ID</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. pgquiz-app-123"
                  value={firebaseConfig.projectId}
                  onChange={(e) => setFirebaseConfig({ ...firebaseConfig, projectId: e.target.value })}
                  required
                />
              </div>
              
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>API Key</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="AIzaSyA..."
                  value={firebaseConfig.apiKey}
                  onChange={(e) => setFirebaseConfig({ ...firebaseConfig, apiKey: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>Auth Domain</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="app.firebaseapp.com"
                    value={firebaseConfig.authDomain}
                    onChange={(e) => setFirebaseConfig({ ...firebaseConfig, authDomain: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>App ID</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="1:12345:web:abcd"
                    value={firebaseConfig.appId}
                    onChange={(e) => setFirebaseConfig({ ...firebaseConfig, appId: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowSettings(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Save & Connect
                </button>
              </div>

              {isFirebaseConnected && (
                <button 
                  type="button" 
                  className="btn btn-danger" 
                  style={{ width: '100%', marginTop: '12px' }}
                  onClick={handleDisconnectFirebase}
                >
                  Disconnect from Firebase
                </button>
              )}
            </form>
          </div>
        </div>
      )}

      {/* 🖥️ Screen: QuizCreator */}
      {screen === 'create' && (
        <QuizCreator 
          onBack={() => setScreen('menu')} 
          onHostQuiz={handleHostQuiz} 
        />
      )}

      {/* 🖥️ Screen: HostLobby */}
      {screen === 'host-lobby' && activeQuiz && (
        <HostLobby 
          pin={sessionPin} 
          quiz={activeQuiz} 
          onStartQuiz={handleStartHostQuiz} 
          onBack={handleExitToMenu} 
        />
      )}

      {/* 🖥️ Screen: HostGameplay */}
      {screen === 'host-gameplay' && activeQuiz && (
        <HostGameplay 
          pin={sessionPin} 
          quiz={activeQuiz} 
          onShowScoreboard={handleShowScoreboard} 
          onQuizFinished={handleQuizFinished} 
        />
      )}

      {/* 🖥️ Screen: HostScoreboard */}
      {screen === 'host-scoreboard' && activeQuiz && (
        <Scoreboard 
          pin={sessionPin} 
          quiz={activeQuiz} 
          players={scoreboardPlayers} 
          onNextQuestion={handleNextQuestion} 
          onBackToMenu={handleExitToMenu} 
        />
      )}

      {/* 🖥️ Screen: HostPodium (Final finish podium step) */}
      {screen === 'host-podium' && activeQuiz && (
        <Scoreboard 
          pin={sessionPin} 
          quiz={activeQuiz} 
          players={scoreboardPlayers} 
          isFinalPodium={true} 
          onNextQuestion={() => {}} 
          onBackToMenu={() => setScreen('host-report')} 
        />
      )}

      {/* 🖥️ Screen: HostReport */}
      {screen === 'host-report' && activeQuiz && (
        <ReportExport 
          quiz={activeQuiz} 
          players={scoreboardPlayers} 
          onBackToMenu={handleExitToMenu} 
        />
      )}

      {/* 📱 Screen: PlayerJoin */}
      {screen === 'join' && (
        <PlayerJoin 
          initialPin={joinPin} 
          onJoined={handleJoinedSession} 
          onBack={handleExitPlayerMode} 
        />
      )}

      {/* 📱 Screen: PlayerLobby */}
      {screen === 'player-lobby' && (
        <PlayerLobby 
          pin={sessionPin} 
          playerName={playerName} 
          playerAvatar={playerAvatar} 
          onGameStarted={handlePlayerGameStarted} 
        />
      )}

      {/* 📱 Screen: PlayerGameplay */}
      {screen === 'player-gameplay' && activeQuiz && (
        <PlayerGameplay 
          pin={sessionPin} 
          playerId={playerId} 
          playerName={playerName} 
          playerAvatar={playerAvatar} 
          quiz={activeQuiz} 
          onExit={handleExitPlayerMode} 
        />
      )}

    </div>
  );
}
