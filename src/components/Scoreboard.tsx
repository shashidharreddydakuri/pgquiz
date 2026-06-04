import { useEffect } from 'react';
import type { Player, Quiz } from '../types/quiz';
import confetti from 'canvas-confetti';
import { Play, Flame, Home } from 'lucide-react';

interface ScoreboardProps {
  pin: string;
  quiz: Quiz;
  players: Player[];
  isFinalPodium?: boolean;
  onNextQuestion?: () => void;
  onBackToMenu: () => void;
}

export default function Scoreboard({ 
  pin: _pin, 
  quiz, 
  players, 
  isFinalPodium = false, 
  onNextQuestion, 
  onBackToMenu 
}: ScoreboardProps) {

  // Sort players by score descending
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  
  // Confetti explosion for final podium winners!
  useEffect(() => {
    if (isFinalPodium && sortedPlayers.length > 0) {
      // Fire confetti from left and right corners
      const duration = 5 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 1000 };

      const randomInRange = (min: number, max: number) => {
        return Math.random() * (max - min) + min;
      };

      const interval = setInterval(() => {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        // since particles fall down, start a bit higher than random
        confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
        confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
      }, 250);

      return () => clearInterval(interval);
    }
  }, [isFinalPodium]);

  // Intermediate leaderboard showing top 5
  const leaderboardPlayers = sortedPlayers.slice(0, 5);

  const handleNext = async () => {
    if (onNextQuestion) {
      onNextQuestion();
    }
  };

  return (
    <div className="app-container" style={{ padding: '40px', maxWidth: '800px' }}>
      
      {/* Header title */}
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <span style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--accent-cyan)', fontWeight: 800 }}>
          {isFinalPodium ? 'Quiz Completed!' : 'Leaderboard'}
        </span>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, margin: '8px 0 0 0' }}>
          {isFinalPodium ? 'The Final Podium 🏆' : 'Round Standings'}
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', marginTop: '4px' }}>{quiz.title}</p>
      </div>

      {/* 1. FINAL PODIUM VIEW */}
      {isFinalPodium ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          
          {/* Podium Steps (2nd, 1st, 3rd) */}
          <div className="podium-container">
            {/* 2nd Place */}
            {sortedPlayers.length > 1 && (
              <div className="podium-col second">
                <div className="podium-avatar" style={{ background: '#c0c0c0' }}>
                  {sortedPlayers[1].avatar}
                </div>
                <div className="podium-name">{sortedPlayers[1].name}</div>
                <div className="podium-score">{sortedPlayers[1].score} pts</div>
                <div className="podium-step">2</div>
              </div>
            )}

            {/* 1st Place */}
            {sortedPlayers.length > 0 && (
              <div className="podium-col first">
                <div className="podium-avatar" style={{ 
                  background: '#ffd700',
                  transform: 'scale(1.15)',
                  boxShadow: '0 8px 25px rgba(255, 215, 0, 0.4)'
                }}>
                  {sortedPlayers[0].avatar}
                </div>
                <div className="podium-name" style={{ fontWeight: 800, fontSize: '1.2rem', marginTop: '12px' }}>
                  {sortedPlayers[0].name}
                </div>
                <div className="podium-score" style={{ fontWeight: 'bold' }}>{sortedPlayers[0].score} pts</div>
                <div className="podium-step">1</div>
              </div>
            )}

            {/* 3rd Place */}
            {sortedPlayers.length > 2 && (
              <div className="podium-col third">
                <div className="podium-avatar" style={{ background: '#cd7f32' }}>
                  {sortedPlayers[2].avatar}
                </div>
                <div className="podium-name">{sortedPlayers[2].name}</div>
                <div className="podium-score">{sortedPlayers[2].score} pts</div>
                <div className="podium-step">3</div>
              </div>
            )}
          </div>

          {/* Full Podium Score list fallback below for other players */}
          {sortedPlayers.length > 3 && (
            <div className="glass-panel" style={{ width: '100%', padding: '24px', marginTop: '32px' }}>
              <h3 style={{ fontSize: '1.15rem', marginBottom: '16px', borderBottom: '1px solid var(--glass-border)', paddingBottom: '8px', textAlign: 'left' }}>
                Runners Up
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {sortedPlayers.slice(3).map((player, idx) => (
                  <div key={player.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, color: 'var(--color-text-secondary)' }}>#{idx + 4}</span>
                      <span>{player.avatar} {player.name}</span>
                    </div>
                    <span style={{ fontWeight: 'bold' }}>{player.score} pts</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Controls */}
          <div style={{ display: 'flex', gap: '16px', marginTop: '40px', width: '100%', maxWidth: '400px' }}>
            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={onBackToMenu}>
              <Home size={16} /> Home
            </button>
          </div>

        </div>
      ) : (
        /* 2. INTERMEDIATE SCOREBOARD VIEW */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          <div className="leaderboard-list">
            {leaderboardPlayers.map((player, index) => {
              const ranks = ['🥇', '🥈', '🥉', '', ''];
              return (
                <div key={player.id} className="leaderboard-row" style={{ animationDelay: `${index * 100}ms` }}>
                  <div className="leaderboard-rank">
                    {ranks[index] ? ranks[index] : `#${index + 1}`}
                  </div>
                  
                  <div className="leaderboard-name">
                    <span style={{ fontSize: '1.35rem' }}>{player.avatar}</span>
                    <span style={{ fontWeight: 700 }}>{player.name}</span>
                    
                    {player.streak > 1 && (
                      <span className="streak-badge">
                        <Flame size={14} fill="red" />
                        {player.streak} Streak!
                      </span>
                    )}
                  </div>

                  <div className="leaderboard-score">
                    {player.score}
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginLeft: '4px', fontWeight: 'normal' }}>pts</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Controls */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--glass-border)', paddingTop: '24px' }}>
            <button 
              className="btn btn-primary" 
              style={{ fontSize: '1.125rem', padding: '12px 32px' }}
              onClick={handleNext}
            >
              Next Question <Play size={18} />
            </button>
          </div>

        </div>
      )}

    </div>
  );
}
