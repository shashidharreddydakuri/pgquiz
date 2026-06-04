import { useEffect, useState } from 'react';
import type { Player, Quiz } from '../types/quiz';
import { getDbAdapter } from '../firebase/dbAdapter';
import { QRCodeSVG } from 'qrcode.react';
import { Users, Play, ArrowLeft, Database, HelpCircle } from 'lucide-react';

interface HostLobbyProps {
  pin: string;
  quiz: Quiz;
  onStartQuiz: () => void;
  onBack: () => void;
}

export default function HostLobby({ pin, quiz, onStartQuiz, onBack }: HostLobbyProps) {
  const [players, setPlayers] = useState<Player[]>([]);
  const db = getDbAdapter();

  useEffect(() => {
    // Subscribe to players in the database for this session PIN
    const unsubscribe = db.subscribeToPlayers(pin, (updatedPlayers) => {
      setPlayers(updatedPlayers);
    });

    return () => unsubscribe();
  }, [pin]);

  const joinUrl = `${window.location.origin}${window.location.pathname}?mode=join&pin=${pin}`;

  const handleStart = async () => {
    // Transition session status to 'question' which syncs to all players
    await db.updateSessionStatus(pin, 'question');
    onStartQuiz();
  };

  return (
    <div className="app-container">
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <button className="btn btn-secondary" onClick={onBack}>
          <ArrowLeft size={18} /> Exit Lobby
        </button>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {db.isMock ? (
            <span className="streak-badge" style={{ background: 'rgba(6, 182, 212, 0.15)', color: 'var(--accent-cyan)', borderColor: 'rgba(6, 182, 212, 0.3)' }}>
              <Database size={14} /> Local Sandbox Mode
            </span>
          ) : (
            <span className="streak-badge" style={{ background: 'rgba(16, 185, 129, 0.15)', color: 'var(--color-opt-green)', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
              <Database size={14} /> Firebase Live Mode
            </span>
          )}
        </div>
      </div>

      {/* Main Lobby Dashboard */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '32px', alignItems: 'start' }}>
        
        {/* Left Side: QR Code and Instructions */}
        <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--color-text-secondary)', marginBottom: '8px' }}>Scan to Join</h2>
          
          <div style={{ background: 'white', padding: '16px', borderRadius: '16px', boxShadow: '0 10px 25px rgba(0,0,0,0.4)', marginBottom: '20px', display: 'inline-flex' }}>
            <QRCodeSVG value={joinUrl} size={180} level="H" includeMargin={false} />
          </div>

          <h3 style={{ fontSize: '1rem', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Or go to</h3>
          <code style={{ fontSize: '0.9rem', wordBreak: 'break-all', marginBottom: '24px', background: 'rgba(0,0,0,0.3)', color: '#fff', padding: '8px 12px', border: '1px solid var(--color-border)' }}>
            {window.location.origin}
          </code>

          <div style={{ borderTop: '1px solid var(--glass-border)', width: '100%', paddingTop: '20px' }}>
            <h3 style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginBottom: '8px' }}>GAME PIN</h3>
            <div style={{ fontSize: '3rem', fontWeight: 800, letterSpacing: '4px', color: 'white', fontFamily: 'var(--font-heading)' }}>
              {pin.slice(0,3)} {pin.slice(3)}
            </div>
          </div>
        </div>

        {/* Right Side: Waiting Room players */}
        <div className="glass-panel" style={{ padding: '32px', minHeight: '420px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--glass-border)', paddingBottom: '16px', marginBottom: '16px' }}>
            <div>
              <h2 style={{ fontSize: '1.75rem', textAlign: 'left' }}>Waiting Room</h2>
              <p style={{ color: 'var(--color-text-secondary)', textAlign: 'left', fontSize: '0.95rem' }}>{quiz.title}</p>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255, 255, 255, 0.05)', padding: '8px 16px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
              <Users size={18} style={{ color: 'var(--accent-purple)' }} />
              <span style={{ fontWeight: 800, fontSize: '1.25rem' }}>{players.length}</span>
            </div>
          </div>

          {/* Players bubble grid */}
          <div style={{ flex: 1 }}>
            {players.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: '240px', color: 'var(--color-text-secondary)' }}>
                <HelpCircle size={48} className="animate-float" style={{ opacity: 0.5, marginBottom: '16px' }} />
                <p style={{ fontSize: '1.1rem' }}>Waiting for players to connect...</p>
                <p style={{ fontSize: '0.85rem', marginTop: '4px' }}>Scan the QR Code or open a new browser tab to join as a player</p>
                
                {db.isMock && (
                  <button 
                    className="btn btn-secondary" 
                    style={{ marginTop: '20px', fontSize: '0.85rem', padding: '8px 16px' }}
                    onClick={() => window.open(joinUrl, '_blank')}
                  >
                    Open Player Tab ↗
                  </button>
                )}
              </div>
            ) : (
              <div className="lobby-players-grid">
                {players.map((player) => (
                  <div key={player.id} className="player-bubble">
                    <div className="player-avatar" style={{ background: `linear-gradient(135deg, var(--accent-purple) 0%, var(--accent-pink) 100%)` }}>
                      {player.avatar}
                    </div>
                    <span style={{ width: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {player.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Start Game controls */}
          <div style={{ marginTop: '24px', borderTop: '1px solid var(--glass-border)', paddingTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
            <button 
              className="btn btn-primary" 
              style={{ fontSize: '1.125rem', padding: '14px 32px' }}
              onClick={handleStart}
            >
              <Play size={20} />
              Start Game
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
