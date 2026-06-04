import { useState, useEffect, useRef } from 'react';
import type { Player, Quiz, Question } from '../types/quiz';
import { getDbAdapter } from '../firebase/dbAdapter';
import { Play } from 'lucide-react';

interface HostGameplayProps {
  pin: string;
  quiz: Quiz;
  onShowScoreboard: (players: Player[], currentQuestionIndex: number) => void;
  onQuizFinished: (players: Player[]) => void;
}

export default function HostGameplay({ pin, quiz, onShowScoreboard, onQuizFinished }: HostGameplayProps) {
  const [session, setSession] = useState<any>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [timeLeft, setTimeLeft] = useState(20);
  const [showAnswer, setShowAnswer] = useState(false);
  const timerRef = useRef<any>(null);

  const db = getDbAdapter();
  const qIndex = session?.activeQuestionIndex ?? 0;
  const currentQuestion: Question | undefined = quiz.questions[qIndex];
  const totalQuestions = quiz.questions.length;

  useEffect(() => {
    // 1. Subscribe to session
    const unsubscribeSession = db.subscribeToSession(pin, (updatedSession) => {
      if (updatedSession) {
        setSession(updatedSession);
        // Reset local answer reveal state if session question advances
        if (updatedSession.status === 'question') {
          setShowAnswer(false);
        } else if (updatedSession.status === 'show-answer') {
          setShowAnswer(true);
        }
      }
    });

    // 2. Subscribe to players
    const unsubscribePlayers = db.subscribeToPlayers(pin, (updatedPlayers) => {
      setPlayers(updatedPlayers);
    });

    return () => {
      unsubscribeSession();
      unsubscribePlayers();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [pin]);

  // Handle timer countdown
  useEffect(() => {
    if (!currentQuestion || showAnswer || !session?.questionActive) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    // Set initial timer value when question changes
    setTimeLeft(currentQuestion.timeLimit);

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        const next = prev - 1;
        
        if (next <= 0) {
          clearInterval(timerRef.current!);
          handleRevealAnswer();
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [qIndex, showAnswer, session?.questionActive]);

  // Calculate answer submissions for the current question
  const getSubmissionsCount = () => {
    if (!currentQuestion) return 0;
    return players.filter(p => p.answers[currentQuestion.id] !== undefined).length;
  };

  const submissionsCount = getSubmissionsCount();
  const activePlayersCount = players.length;

  // Auto reveal answer if everyone has submitted
  useEffect(() => {
    if (
      activePlayersCount > 0 && 
      submissionsCount === activePlayersCount && 
      !showAnswer && 
      session?.questionActive
    ) {
      handleRevealAnswer();
    }
  }, [submissionsCount, activePlayersCount, showAnswer, session?.questionActive]);

  const handleRevealAnswer = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setShowAnswer(true);
    
    // Set question inactive so players cannot answer anymore
    await db.setQuestionActive(pin, false, 0);
    await db.updateSessionStatus(pin, 'show-answer');
  };

  const handleNext = async () => {
    // Save updated player state list
    const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
    
    if (qIndex + 1 < totalQuestions) {
      // Transition to scoreboard screen for host
      await db.updateSessionStatus(pin, 'scoreboard');
      onShowScoreboard(sortedPlayers, qIndex);
    } else {
      // Transition to final podium screen
      await db.updateSessionStatus(pin, 'podium');
      onQuizFinished(sortedPlayers);
    }
  };

  if (!currentQuestion || !session) {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <div className="form-input" style={{ width: 'auto', padding: '40px' }}>
          Loading question...
        </div>
      </div>
    );
  }

  // Calculate stats for answer choices
  const getOptionStats = () => {
    const stats = [0, 0, 0, 0];
    players.forEach(p => {
      const ans = p.answers[currentQuestion.id];
      if (ans !== undefined && ans.selectedOption >= 0 && ans.selectedOption < 4) {
        stats[ans.selectedOption]++;
      }
    });
    return stats;
  };

  const optionStats = getOptionStats();
  const maxStatVal = Math.max(...optionStats, 1);

  // SVG Circular progress timer calculations
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = currentQuestion ? circumference - (timeLeft / currentQuestion.timeLimit) * circumference : 0;

  const shapes = ['▲', '◆', '●', '■'];
  const optionClasses = ['opt-a', 'opt-b', 'opt-c', 'opt-d'];

  return (
    <div className="app-container-full" style={{ background: 'var(--color-bg-deep)', display: 'flex', flexDirection: 'column' }}>
      
      {/* Top Header details */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 40px', background: 'rgba(0,0,0,0.2)', borderBottom: '1px solid var(--glass-border)' }}>
        <div>
          <span style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--accent-cyan)', fontWeight: 800 }}>
            Question {qIndex + 1} of {totalQuestions}
          </span>
          <h2 style={{ fontSize: '1.25rem', margin: 0, textAlign: 'left' }}>{quiz.title}</h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--color-text-secondary)' }}>Answers</span>
            <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>
              {submissionsCount} <span style={{ color: 'var(--color-text-secondary)', fontSize: '1rem' }}>/ {activePlayersCount}</span>
            </div>
          </div>

          {!showAnswer ? (
            <button className="btn btn-secondary" onClick={handleRevealAnswer}>
              Skip
            </button>
          ) : (
            <button className="btn btn-primary" onClick={handleNext}>
              Next <Play size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Main Showcase Panel */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '40px' }}>
        
        {/* Question Text */}
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '40px', maxWidth: '900px', lineHeight: '1.3', textAlign: 'center' }}>
          {currentQuestion.text}
        </h1>

        {/* Center Section: Countdown OR Distribution Chart */}
        <div style={{ width: '100%', maxWidth: '800px', height: '240px', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '40px' }}>
          {!showAnswer ? (
            /* circular countdown timer */
            <div className="timer-container">
              <svg className="timer-circle">
                <circle className="timer-bg" cx="50" cy="50" r={radius} />
                <circle 
                  className="timer-bar" 
                  cx="50" 
                  cy="50" 
                  r={radius} 
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className="timer-text">{timeLeft}</div>
            </div>
          ) : (
            /* Answer distribution stats bar chart */
            <div className="chart-container">
              {optionStats.map((count, optIdx) => {
                const heightPercent = (count / maxStatVal) * 100;
                const isCorrect = optIdx === currentQuestion.correctOption;
                return (
                  <div key={optIdx} className="chart-column-wrapper">
                    <span className="chart-count">{count}</span>
                    <div className="chart-bar-outer">
                      <div 
                        className={`chart-bar-inner ${optionClasses[optIdx]} ${showAnswer && !isCorrect ? 'disabled' : ''}`}
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>
                    <div className={`chart-icon-shape ${optionClasses[optIdx]}`} style={{ color: 'white' }}>
                      {shapes[optIdx]}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Answer options cards layout */}
      <div style={{ padding: '0 40px 40px 40px', width: '100%', maxWidth: '1200px', margin: '0 auto' }}>
        <div className="options-grid">
          {currentQuestion.options.map((option, idx) => {
            const isCorrect = idx === currentQuestion.correctOption;

            return (
              <div 
                key={idx} 
                className={`option-btn ${optionClasses[idx]}`}
                style={{ 
                  opacity: showAnswer && !isCorrect ? 0.35 : 1,
                  border: showAnswer && isCorrect ? '4px solid #fff' : 'none',
                  transition: 'all 0.3s ease'
                }}
              >
                <div className="option-shape">
                  {shapes[idx]}
                </div>
                <span style={{ fontSize: '1.25rem' }}>{option}</span>
                
                {showAnswer && isCorrect && (
                  <div style={{ 
                    position: 'absolute', 
                    right: '24px', 
                    top: '50%', 
                    transform: 'translateY(-50%)',
                    background: 'white', 
                    color: idx === 0 ? 'var(--color-opt-red)' : idx === 1 ? 'var(--color-opt-blue)' : idx === 2 ? 'var(--color-opt-yellow)' : 'var(--color-opt-green)',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 900
                  }}>
                    ✓
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
