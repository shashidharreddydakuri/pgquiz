import { useState, useEffect, useRef } from 'react';
import type { Player, Quiz, QuizSession, Question } from '../types/quiz';
import { getDbAdapter } from '../firebase/dbAdapter';
import { Flame, Award, Loader2 } from 'lucide-react';

interface PlayerGameplayProps {
  pin: string;
  playerId: string;
  playerName: string;
  playerAvatar: string;
  quiz: Quiz;
  onExit: () => void;
}

export default function PlayerGameplay({ pin, playerId, playerName, playerAvatar, quiz, onExit }: PlayerGameplayProps) {
  const [session, setSession] = useState<QuizSession | null>(null);
  const [playerState, setPlayerState] = useState<Player | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(20);
  
  // Track timestamps for accurate reaction time
  const questionStartTimeRef = useRef<number>(0);

  const db = getDbAdapter();
  
  const qIndex = session?.activeQuestionIndex ?? 0;
  const activeQuiz = session?.quiz || quiz;
  const currentQuestion: Question | undefined = activeQuiz?.questions[qIndex];

  useEffect(() => {
    // 1. Subscribe to session
    const unsubscribeSession = db.subscribeToSession(pin, (updatedSession) => {
      if (!updatedSession) {
        // Session ended
        alert("The host has ended this game session.");
        onExit();
        return;
      }
      
      setSession(updatedSession);
    });

    // 2. Subscribe to this player's state
    const unsubscribePlayer = db.subscribeToMyPlayerState(pin, playerId, (playerData) => {
      setPlayerState(playerData);
    });

    return () => {
      unsubscribeSession();
      unsubscribePlayer();
    };
  }, [pin, playerId]);

  // Reset answer states when the active question changes
  useEffect(() => {
    setSelectedOption(null);
    setHasSubmitted(false);
    questionStartTimeRef.current = Date.now();
    if (currentQuestion) {
      setTimeLeft(currentQuestion.timeLimit);
    }
  }, [qIndex, currentQuestion]);

  // Local timer countdown for player device
  useEffect(() => {
    if (!currentQuestion || !session?.questionActive) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [qIndex, session?.questionActive, currentQuestion]);

  const handleSelectOption = async (optIndex: number) => {
    if (hasSubmitted || !currentQuestion || !session?.questionActive) return;

    setSelectedOption(optIndex);
    setHasSubmitted(true);

    const timeTakenMs = Date.now() - questionStartTimeRef.current;
    const timeTakenSec = Math.min(timeTakenMs / 1000, currentQuestion.timeLimit);
    
    // Check correctness
    const isCorrect = optIndex === currentQuestion.correctOption;

    // Point Calculation Algorithm (QuizStyle):
    // Points = Round(BasePoints * (1 - (timeTaken / timeLimit) / 2))
    // Meaning answering instantly yields 100% points, answering at the final second yields 50% points.
    let pointsEarned = 0;
    if (isCorrect) {
      const speedRatio = timeTakenSec / currentQuestion.timeLimit; // 0 to 1
      const multiplier = 1 - (speedRatio / 2); // 1.0 down to 0.5
      pointsEarned = Math.round(currentQuestion.points * multiplier);
    }

    try {
      await db.submitPlayerAnswer(
        pin, 
        playerId, 
        currentQuestion.id, 
        optIndex, 
        isCorrect, 
        timeTakenSec, 
        pointsEarned
      );
    } catch (err) {
      console.error("Failed to submit answer", err);
    }
  };

  if (!session || !currentQuestion) {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Loader2 size={32} className="spin-animate" style={{ animation: 'spin-slow 1.5s linear infinite', color: 'var(--accent-purple)' }} />
      </div>
    );
  }

  const shapes = ['▲', '◆', '●', '■'];
  const optionClasses = ['opt-a', 'opt-b', 'opt-c', 'opt-d'];

  // 1. LOBBY OR TRANSITION STATE (No active question in DB yet, or host on transition)
  if (session.status === 'lobby') {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>Get Ready!</h2>
        <p style={{ color: 'var(--color-text-secondary)' }}>The quiz is starting shortly...</p>
      </div>
    );
  }

  // 2. ACTIVE QUESTION / SUBMITTING STATE
  if (session.status === 'question') {
    if (hasSubmitted) {
      return (
        <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
          <div style={{ textAlign: 'center', padding: '32px' }} className="animate-float">
            <div className={`player-option-btn ${optionClasses[selectedOption ?? 0]}`} style={{ width: '80px', height: '80px', margin: '0 auto 24px', borderRadius: '20px' }}>
              <span style={{ fontSize: '2rem', color: 'white' }}>{shapes[selectedOption ?? 0]}</span>
            </div>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '8px' }}>Answer Submitted!</h2>
            <p style={{ color: 'var(--color-text-secondary)' }}>Waiting for other players to answer...</p>
            
            {/* Pulsing countdown placeholder */}
            <div style={{ marginTop: '24px', display: 'flex', gap: '6px', justifyContent: 'center', color: 'var(--accent-cyan)' }}>
              <span style={{ fontWeight: 800 }}>Timer left: {timeLeft}s</span>
            </div>
          </div>
        </div>
      );
    }

    // Number of choices for this question (usually 4)
    const activeOptionsCount = currentQuestion.options.length;

    return (
      <div className="app-container-full" style={{ padding: '16px', display: 'flex', flexDirection: 'column', height: '100vh' }}>
        {/* Simple top status */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', padding: '0 8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.25rem' }}>{playerAvatar}</span>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-text-secondary)' }}>
              {playerName} (Q {qIndex + 1}/{session.totalQuestions})
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.06)', padding: '4px 12px', borderRadius: '12px' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'white' }}>{timeLeft}s</span>
          </div>
        </div>

        {/* Large touch grid options with actual text */}
        <div style={{ 
          flex: 1, 
          display: 'grid', 
          gridTemplateColumns: '1fr', 
          gridTemplateRows: `repeat(${activeOptionsCount}, 1fr)`, 
          gap: '12px',
          paddingBottom: '8px'
        }}>
          {Array.from({ length: activeOptionsCount }).map((_, idx) => (
            <button
              key={idx}
              className={`player-option-btn ${optionClasses[idx]}`}
              onClick={() => handleSelectOption(idx)}
              style={{
                border: 'none',
                outline: 'none',
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-start',
                padding: '16px 20px',
                gap: '16px',
                textAlign: 'left'
              }}
            >
              <div style={{ 
                width: '36px', 
                height: '36px', 
                borderRadius: '8px', 
                background: 'rgba(255, 255, 255, 0.2)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                fontSize: '1.25rem', 
                fontWeight: 800,
                flexShrink: 0
              }}>
                {shapes[idx]}
              </div>
              <span style={{ 
                fontSize: '1.1rem', 
                fontWeight: 700, 
                color: 'white', 
                lineHeight: '1.3',
                wordBreak: 'break-word',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: '-webkit-box',
                WebkitLineClamp: 3,
                WebkitBoxOrient: 'vertical'
              }}>
                {currentQuestion.options[idx]}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 3. SHOW ANSWER REVEAL STATE (Host revealed result)
  if (session.status === 'show-answer') {
    const playerAns = playerState?.answers[currentQuestion.id];
    const isCorrect = playerAns?.isCorrect ?? false;
    const points = playerAns?.pointsEarned ?? 0;

    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: isCorrect ? 'rgba(16, 185, 129, 0.05)' : 'rgba(239, 68, 68, 0.05)' }}>
        <div className="glass-panel" style={{ 
          padding: '40px', 
          textAlign: 'center', 
          maxWidth: '380px', 
          width: '100%',
          borderTop: isCorrect ? '4px solid var(--color-opt-green)' : '4px solid var(--color-opt-red)',
          boxShadow: isCorrect ? '0 10px 30px rgba(16, 185, 129, 0.15)' : '0 10px 30px rgba(239, 68, 68, 0.15)'
        }}>
          {isCorrect ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
              <div style={{ color: 'var(--color-opt-green)', background: 'rgba(16,185,129,0.1)', padding: '16px', borderRadius: '50%' }}>
                <CheckCircle2 size={48} />
              </div>
              <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--color-opt-green)' }}>CORRECT!</h2>
              <div style={{ fontSize: '2.5rem', fontWeight: 900, color: 'white', fontFamily: 'var(--font-heading)' }}>
                +{points} <span style={{ fontSize: '1rem', color: 'var(--color-text-secondary)' }}>pts</span>
              </div>
              
              {playerState && playerState.streak > 1 && (
                <div className="streak-badge" style={{ fontSize: '1rem', padding: '6px 16px', borderRadius: '20px' }}>
                  <Flame size={18} fill="red" />
                  <span>{playerState.streak} Streak!</span>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
              <div style={{ color: 'var(--color-opt-red)', background: 'rgba(239,68,68,0.1)', padding: '16px', borderRadius: '50%' }}>
                <XCircle size={48} />
              </div>
              <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--color-opt-red)' }}>INCORRECT</h2>
              <p style={{ color: 'var(--color-text-secondary)' }}>Don't worry, get the next one faster!</p>
              <div style={{ fontSize: '1.25rem', color: 'white', fontWeight: 700 }}>
                Score: {playerState?.score ?? 0} pts
              </div>
            </div>
          )}

          {/* Ranking display */}
          <div style={{ borderTop: '1px solid var(--glass-border)', marginTop: '32px', paddingTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-cyan)' }}>
              <Award size={18} />
              <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Current Rank</span>
            </div>
            {playerState && (
              <span style={{ fontSize: '1.125rem', fontWeight: 800 }}>
                {/* Score is sorted descending in host, so we calculate index here or display local rank */}
                {playerState.score > 0 ? 'See Screen!' : 'Join in!'}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 4. SCOREBOARD OR PODIUM SCREEN (Host presenting scoreboards)
  return (
    <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      <div style={{ textAlign: 'center', padding: '32px' }} className="animate-float">
        <Award size={48} style={{ color: 'var(--accent-purple)', marginBottom: '16px' }} />
        <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '8px' }}>Round Finished!</h2>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.95rem', marginBottom: '16px' }}>
          Check the presenter's big screen for leaderboards and final podium standings.
        </p>
        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#fff' }}>
          Your Score: {playerState?.score ?? 0} <span style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>pts</span>
        </div>
      </div>
    </div>
  );
}

// Custom AlertCircle wrapper for compilation safety
function CheckCircle2(props: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={props.size || 24} height={props.size || 24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-check-circle-2">
      <circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>
    </svg>
  );
}

function XCircle(props: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={props.size || 24} height={props.size || 24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-x-circle">
      <circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>
    </svg>
  );
}
