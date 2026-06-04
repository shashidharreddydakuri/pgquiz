import { useEffect, useState } from 'react';
import { getDbAdapter } from '../firebase/dbAdapter';
import { Loader2 } from 'lucide-react';

interface PlayerLobbyProps {
  pin: string;
  playerName: string;
  playerAvatar: string;
  onGameStarted: () => void;
}

export default function PlayerLobby({ pin, playerName, playerAvatar, onGameStarted }: PlayerLobbyProps) {
  const [sessionTitle, setSessionTitle] = useState('Loading session...');
  const db = getDbAdapter();

  useEffect(() => {
    // Subscribe to session state
    const unsubscribe = db.subscribeToSession(pin, (session) => {
      if (session) {
        setSessionTitle(session.quizTitle);
        // If host starts quiz, transition player screen
        if (session.status === 'question') {
          onGameStarted();
        }
      }
    });

    return () => unsubscribe();
  }, [pin, onGameStarted]);

  return (
    <div className="app-container" style={{ justifyContent: 'center', maxWidth: '440px', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', boxShadow: 'var(--shadow-glow-pink)' }}>
        
        {/* Pulsing Avatar Ring */}
        <div style={{ position: 'relative', display: 'inline-flex', justifyContent: 'center', alignItems: 'center', marginBottom: '24px' }}>
          {/* Animated Spinner Ring */}
          <div style={{ 
            position: 'absolute', 
            inset: '-10px', 
            borderRadius: '50%', 
            border: '3px solid transparent', 
            borderTopColor: 'var(--accent-purple)', 
            borderBottomColor: 'var(--accent-pink)', 
            animation: 'spin-slow 3s linear infinite'
          }} />
          
          <div className="player-avatar" style={{ 
            width: '100px', 
            height: '100px', 
            fontSize: '3rem', 
            background: 'linear-gradient(135deg, var(--accent-purple) 0%, var(--accent-pink) 100%)',
            border: '4px solid white',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {playerAvatar}
          </div>
        </div>

        <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '8px' }}>{playerName}</h2>
        <span style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', background: 'rgba(255,255,255,0.06)', padding: '6px 14px', borderRadius: '12px', display: 'inline-block', marginBottom: '32px' }}>
          PIN: {pin}
        </span>

        <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', color: 'var(--accent-cyan)', marginBottom: '8px', fontWeight: 600 }}>{sessionTitle}</h3>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.95rem', lineHeight: '1.4' }}>
            Check your name on the presenter's screen. The game will start shortly!
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '24px', color: 'var(--color-text-secondary)' }}>
          <Loader2 size={16} className="spin-animate" style={{ animation: 'spin-slow 1s linear infinite' }} />
          <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>Waiting for host to start...</span>
        </div>

      </div>
    </div>
  );
}
