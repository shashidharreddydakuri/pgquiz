import { useState } from 'react';
import { getDbAdapter } from '../firebase/dbAdapter';
import { ArrowRight, Sparkles } from 'lucide-react';

interface PlayerJoinProps {
  initialPin?: string;
  onJoined: (pin: string, playerId: string, playerName: string, playerAvatar: string) => void;
  onBack: () => void;
}

const EMOJIS = ['🚀', '🔥', '🦄', '🐱', '🦊', '🍕', '🎮', '🌈', '🥑', '👾', '🦁', '🍩'];

export default function PlayerJoin({ initialPin = '', onJoined, onBack }: PlayerJoinProps) {
  const [pin, setPin] = useState(initialPin);
  const [nickname, setNickname] = useState('');
  const [selectedEmoji, setSelectedEmoji] = useState(EMOJIS[0]);
  const [step, setStep] = useState(initialPin ? 2 : 1); // 1 = PIN entry, 2 = Nickname/Avatar entry
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const db = getDbAdapter();

  // Validate the PIN
  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pin.trim().replace(/\s/g, '');
    if (cleanPin.length !== 6) {
      setError('PIN must be 6 digits.');
      return;
    }

    setLoading(true);
    setError('');

    // Check if session exists in DB
    db.subscribeToSession(cleanPin, (session) => {
      setLoading(false);
      if (session) {
        if (session.status !== 'lobby') {
          setError('This quiz session has already started or finished.');
        } else {
          setPin(cleanPin);
          setStep(2);
        }
      } else {
        setError('Game PIN not found. Please double check.');
      }
    });
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) {
      setError('Please enter a nickname.');
      return;
    }
    if (nickname.length > 15) {
      setError('Nickname must be under 15 characters.');
      return;
    }

    setLoading(true);
    setError('');

    const playerId = 'player_' + Math.random().toString(36).substring(2, 9);
    
    try {
      await db.joinSession(pin, {
        id: playerId,
        name: nickname.trim(),
        avatar: selectedEmoji
      });
      onJoined(pin, playerId, nickname.trim(), selectedEmoji);
    } catch (err) {
      setError('Failed to join session. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="app-container" style={{ justifyContent: 'center', maxWidth: '440px', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* Brand logo details */}
      <div style={{ textAlign: 'center', marginBottom: '32px' }} className="animate-float">
        <h1 style={{ 
          fontSize: '3.5rem', 
          fontWeight: 900, 
          background: 'linear-gradient(135deg, var(--accent-cyan) 0%, var(--accent-purple) 50%, var(--accent-pink) 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          margin: 0,
          letterSpacing: '-2px'
        }}>
          pgquiz
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '1rem', marginTop: '4px', letterSpacing: '1px', textTransform: 'uppercase' }}>
          the ultimate quiz engine
        </p>
      </div>

      {/* Box panel */}
      <div className="glass-panel" style={{ padding: '32px', boxShadow: 'var(--shadow-glow)' }}>
        
        {/* Step 1: Game PIN entry */}
        {step === 1 && (
          <form onSubmit={handleVerifyPin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h2 style={{ fontSize: '1.5rem', textAlign: 'center', marginBottom: '8px' }}>Enter Game PIN</h2>
            
            <div>
              <input 
                type="text" 
                pattern="[0-9]*"
                inputMode="numeric"
                className="form-input" 
                style={{ textAlign: 'center', fontSize: '1.75rem', fontWeight: 800, letterSpacing: '4px', padding: '16px' }}
                placeholder="000 000"
                maxLength={7}
                value={pin}
                onChange={(e) => {
                  setError('');
                  // Auto-format spacing if desired
                  setPin(e.target.value.replace(/[^0-9]/g, ''));
                }}
                disabled={loading}
              />
            </div>

            {error && (
              <div style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.875rem', justifyContent: 'center' }}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%', padding: '14px', fontSize: '1.1rem' }}
              disabled={loading || !pin}
            >
              {loading ? 'Verifying...' : 'Next'}
              {!loading && <ArrowRight size={18} />}
            </button>

            <button 
              type="button" 
              className="btn btn-secondary" 
              style={{ width: '100%', padding: '12px', fontSize: '0.95rem' }} 
              onClick={onBack}
            >
              Cancel
            </button>
          </form>
        )}

        {/* Step 2: Nickname & Avatar selection */}
        {step === 2 && (
          <form onSubmit={handleJoin} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ textAlign: 'center' }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '4px' }}>Choose Nickname</h2>
              <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', background: 'rgba(255,255,255,0.06)', padding: '4px 10px', borderRadius: '8px' }}>
                PIN: {pin}
              </span>
            </div>

            {/* Selected Avatar Showcase */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div className="player-avatar" style={{ 
                width: '80px', 
                height: '80px', 
                fontSize: '2.5rem', 
                background: 'linear-gradient(135deg, var(--accent-purple) 0%, var(--accent-pink) 100%)',
                boxShadow: 'var(--shadow-glow)',
                border: '3px solid white',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {selectedEmoji}
              </div>
            </div>

            {/* Preset emoji picker list */}
            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '8px', textAlign: 'center' }}>
                Select Avatar Emoji
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '10px' }}>
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    style={{
                      fontSize: '1.5rem',
                      background: selectedEmoji === emoji ? 'rgba(255, 255, 255, 0.15)' : 'transparent',
                      border: selectedEmoji === emoji ? '2px solid var(--accent-purple)' : '2px solid transparent',
                      borderRadius: '12px',
                      padding: '6px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      outline: 'none'
                    }}
                    onClick={() => setSelectedEmoji(emoji)}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Nickname input */}
            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '6px' }}>
                Nickname
              </label>
              <input 
                type="text" 
                className="form-input" 
                maxLength={15}
                placeholder="Enter nickname"
                style={{ textAlign: 'center', fontWeight: 600 }}
                value={nickname}
                onChange={(e) => {
                  setError('');
                  setNickname(e.target.value);
                }}
                disabled={loading}
                autoFocus
              />
            </div>

            {error && (
              <div style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.875rem', justifyContent: 'center' }}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%', padding: '14px', fontSize: '1.1rem' }}
              disabled={loading || !nickname}
            >
              {loading ? 'Joining Game...' : "OK, Go!"}
              {!loading && <Sparkles size={18} />}
            </button>
          </form>
        )}

      </div>
    </div>
  );
}

// Custom AlertCircle wrapper for compilation safety
function AlertCircle(props: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={props.size || 24} height={props.size || 24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-alert-circle">
      <circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>
    </svg>
  );
}
