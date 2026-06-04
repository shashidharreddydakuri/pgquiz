import React, { useState, useEffect } from 'react';
import type { Quiz, Question } from '../types/quiz';
import { Plus, Trash, Save, Play, ArrowLeft, Download, Upload } from 'lucide-react';

interface QuizCreatorProps {
  onBack: () => void;
  onHostQuiz: (quiz: Quiz) => void;
}

const DEFAULT_QUIZ: Quiz = {
  id: 'web-dev-trivia',
  title: 'Web Development Trivia 🚀',
  description: 'Test your knowledge on HTML, CSS, JavaScript, and modern web frameworks!',
  createdAt: Date.now(),
  questions: [
    {
      id: 'q1',
      text: 'What does HTML stand for?',
      options: [
        'Hyper Text Markup Language',
        'High Text Markup Language',
        'Hyper Tabular Markup Language',
        'Hyperlinks and Text Markup Language'
      ],
      correctOption: 0,
      timeLimit: 20,
      points: 1000
    },
    {
      id: 'q2',
      text: 'Which CSS property is used to control text color?',
      options: [
        'text-color',
        'font-color',
        'color',
        'fg-color'
      ],
      correctOption: 2,
      timeLimit: 15,
      points: 1000
    },
    {
      id: 'q3',
      text: 'What does the "C" in CSS stand for?',
      options: [
        'Creative',
        'Cascading',
        'Complex',
        'Computer'
      ],
      correctOption: 1,
      timeLimit: 20,
      points: 1000
    },
    {
      id: 'q4',
      text: 'Which of the following is NOT a JavaScript primitive data type?',
      options: [
        'String',
        'Boolean',
        'Object',
        'Undefined'
      ],
      correctOption: 2,
      timeLimit: 20,
      points: 1000
    },
    {
      id: 'q5',
      text: 'Is JavaScript single-threaded or multi-threaded?',
      options: [
        'Single-threaded',
        'Multi-threaded',
        'It depends on the browser',
        'It depends on the OS'
      ],
      correctOption: 0,
      timeLimit: 20,
      points: 1200
    }
  ]
};

export default function QuizCreator({ onBack, onHostQuiz }: QuizCreatorProps) {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  
  // Load quizzes from localStorage or pre-populate with default (with self-healing)
  useEffect(() => {
    const stored = localStorage.getItem('pgquiz_quizzes');
    let loadedQuizzes: Quiz[] = [];
    if (stored) {
      try {
        loadedQuizzes = JSON.parse(stored);
      } catch (e) {
        console.error(e);
      }
    }
    
    if (loadedQuizzes.length === 0) {
      loadedQuizzes = [DEFAULT_QUIZ];
    }

    // Self-healing: Ensure every question has a unique ID to isolate radio groups
    const healedQuizzes = loadedQuizzes.map(quiz => {
      const healedQuestions = quiz.questions.map(q => ({
        ...q,
        id: q.id || 'q_' + Math.random().toString(36).substring(2, 9)
      }));
      return {
        ...quiz,
        questions: healedQuestions
      };
    });

    localStorage.setItem('pgquiz_quizzes', JSON.stringify(healedQuizzes));
    setQuizzes(healedQuizzes);
  }, []);

  const saveQuizzes = (updatedQuizzes: Quiz[]) => {
    localStorage.setItem('pgquiz_quizzes', JSON.stringify(updatedQuizzes));
    setQuizzes(updatedQuizzes);
  };

  const handleCreateNewQuiz = () => {
    const newQuiz: Quiz = {
      id: Math.random().toString(36).substring(2, 9),
      title: 'New Quiz',
      description: 'Describe your awesome quiz here.',
      createdAt: Date.now(),
      questions: [
        {
          id: Math.random().toString(36).substring(2, 9),
          text: 'Sample Question 1',
          options: ['Option A', 'Option B', 'Option C', 'Option D'],
          correctOption: 0,
          timeLimit: 20,
          points: 1000
        }
      ]
    };
    const updated = [newQuiz, ...quizzes];
    setActiveQuiz(newQuiz);
    saveQuizzes(updated);
  };

  const handleUpdateQuizTitle = (title: string) => {
    if (!activeQuiz) return;
    const updated = { ...activeQuiz, title };
    setActiveQuiz(updated);
    saveQuizzes(quizzes.map(q => q.id === activeQuiz.id ? updated : q));
  };

  const handleUpdateQuizDescription = (description: string) => {
    if (!activeQuiz) return;
    const updated = { ...activeQuiz, description };
    setActiveQuiz(updated);
    saveQuizzes(quizzes.map(q => q.id === activeQuiz.id ? updated : q));
  };

  const handleAddQuestion = () => {
    if (!activeQuiz) return;
    const newQuestion: Question = {
      id: Math.random().toString(36).substring(2, 9),
      text: 'New Question',
      options: ['Option 1', 'Option 2', 'Option 3', 'Option 4'],
      correctOption: 0,
      timeLimit: 20,
      points: 1000
    };
    const updated = {
      ...activeQuiz,
      questions: [...activeQuiz.questions, newQuestion]
    };
    setActiveQuiz(updated);
    saveQuizzes(quizzes.map(q => q.id === activeQuiz.id ? updated : q));
  };

  const handleUpdateQuestion = (qIndex: number, field: keyof Question, value: any) => {
    if (!activeQuiz) return;
    const updatedQuestions = [...activeQuiz.questions];
    updatedQuestions[qIndex] = {
      ...updatedQuestions[qIndex],
      [field]: value
    };
    const updated = { ...activeQuiz, questions: updatedQuestions };
    setActiveQuiz(updated);
    saveQuizzes(quizzes.map(q => q.id === activeQuiz.id ? updated : q));
  };

  const handleUpdateOption = (qIndex: number, optIndex: number, val: string) => {
    if (!activeQuiz) return;
    const updatedQuestions = [...activeQuiz.questions];
    const updatedOptions = [...updatedQuestions[qIndex].options];
    updatedOptions[optIndex] = val;
    updatedQuestions[qIndex].options = updatedOptions;
    
    const updated = { ...activeQuiz, questions: updatedQuestions };
    setActiveQuiz(updated);
    saveQuizzes(quizzes.map(q => q.id === activeQuiz.id ? updated : q));
  };

  const handleDeleteQuestion = (qIndex: number) => {
    if (!activeQuiz) return;
    if (activeQuiz.questions.length <= 1) {
      alert("A quiz must have at least one question.");
      return;
    }
    const updatedQuestions = activeQuiz.questions.filter((_, i) => i !== qIndex);
    const updated = { ...activeQuiz, questions: updatedQuestions };
    setActiveQuiz(updated);
    saveQuizzes(quizzes.map(q => q.id === activeQuiz.id ? updated : q));
  };

  const handleDeleteQuiz = (quizId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this quiz?")) {
      const updated = quizzes.filter(q => q.id !== quizId);
      saveQuizzes(updated);
      if (activeQuiz?.id === quizId) {
        setActiveQuiz(null);
      }
    }
  };

  // Export Quiz as JSON file
  const handleExportQuiz = (quiz: Quiz, e: React.MouseEvent) => {
    e.stopPropagation();
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(quiz, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${quiz.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_quiz.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import Quiz from JSON file
  const handleImportQuiz = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const file = e.target.files?.[0];
    if (!file) return;

    fileReader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (imported.title && Array.isArray(imported.questions) && imported.questions.length > 0) {
          const importedQuestions = imported.questions.map((q: any) => ({
            ...q,
            id: q.id || 'q_' + Math.random().toString(36).substring(2, 9)
          }));

          const newQuiz: Quiz = {
            id: Math.random().toString(36).substring(2, 9),
            title: imported.title,
            description: imported.description || '',
            createdAt: Date.now(),
            questions: importedQuestions
          };
          const updated = [newQuiz, ...quizzes];
          saveQuizzes(updated);
          alert(`Successfully imported "${newQuiz.title}"!`);
        } else {
          alert("Invalid quiz file format.");
        }
      } catch (err) {
        alert("Failed to parse JSON file.");
      }
    };
    fileReader.readAsText(file);
  };

  return (
    <div className="app-container">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }} className="no-print">
        <button className="btn btn-secondary" onClick={activeQuiz ? () => setActiveQuiz(null) : onBack}>
          <ArrowLeft size={18} />
          {activeQuiz ? 'All Quizzes' : 'Back to Home'}
        </button>
        <h1 style={{ fontSize: '2rem', margin: 0 }}>pgquiz creator</h1>
        {activeQuiz ? (
          <button className="btn btn-primary" onClick={() => onHostQuiz(activeQuiz)}>
            <Play size={18} />
            Host this quiz
          </button>
        ) : (
          <div style={{ display: 'flex', gap: '12px' }}>
            <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
              <Upload size={18} />
              Import Quiz
              <input type="file" accept=".json" onChange={handleImportQuiz} style={{ display: 'none' }} />
            </label>
            <button className="btn btn-primary" onClick={handleCreateNewQuiz}>
              <Plus size={18} />
              New Quiz
            </button>
          </div>
        )}
      </div>

      {/* Main List */}
      {!activeQuiz ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
          {quizzes.map(quiz => (
            <div key={quiz.id} className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '220px' }}>
              <div>
                <h3 style={{ fontSize: '1.5rem', marginBottom: '8px', textAlign: 'left' }}>{quiz.title}</h3>
                <p style={{ color: 'var(--color-text-secondary)', textAlign: 'left', fontSize: '0.95rem', marginBottom: '16px' }}>{quiz.description}</p>
                <div style={{ display: 'inline-flex', background: 'rgba(255,255,255,0.06)', padding: '4px 12px', borderRadius: '12px', fontSize: '0.85rem', fontWeight: 600 }}>
                  {quiz.questions.length} questions
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => onHostQuiz(quiz)}>
                  <Play size={16} /> Host
                </button>
                <button className="btn btn-secondary" onClick={() => setActiveQuiz(quiz)}>
                  Edit
                </button>
                <button className="btn btn-secondary" title="Export Quiz as JSON" onClick={(e) => handleExportQuiz(quiz, e)}>
                  <Download size={16} />
                </button>
                {quiz.id !== 'web-dev-trivia' && (
                  <button className="btn btn-danger" onClick={(e) => handleDeleteQuiz(quiz.id, e)}>
                    <Trash size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Edit Quiz Panel */
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '32px', alignItems: 'start' }}>
          
          {/* Left panel: Info */}
          <div className="glass-panel" style={{ padding: '24px', position: 'sticky', top: '24px' }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '20px', textAlign: 'left' }}>Quiz Settings</h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'left' }}>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '6px' }}>Quiz Title</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={activeQuiz.title} 
                  onChange={(e) => handleUpdateQuizTitle(e.target.value)} 
                />
              </div>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '6px' }}>Description</label>
                <textarea 
                  className="form-input" 
                  style={{ minHeight: '100px', resize: 'vertical' }}
                  value={activeQuiz.description} 
                  onChange={(e) => handleUpdateQuizDescription(e.target.value)} 
                />
              </div>
            </div>

            <button className="btn btn-primary" style={{ width: '100%', marginTop: '24px' }} onClick={onBack}>
              <Save size={18} />
              Save and Exit
            </button>
          </div>

          {/* Right panel: Questions list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '1.5rem' }}>Questions ({activeQuiz.questions.length})</h2>
              <button className="btn btn-secondary" onClick={handleAddQuestion}>
                <Plus size={18} /> Add Question
              </button>
            </div>

            {activeQuiz.questions.map((question, qIndex) => (
              <div key={question.id} className="glass-panel" style={{ padding: '24px', borderLeft: '4px solid var(--accent-purple)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <span style={{ fontWeight: 800, fontSize: '1.125rem', color: 'var(--accent-cyan)' }}>Question {qIndex + 1}</span>
                  <button className="btn btn-danger" style={{ padding: '8px 12px' }} onClick={() => handleDeleteQuestion(qIndex)}>
                    <Trash size={16} />
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'left', marginBottom: '20px' }}>
                  <div>
                    <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '6px' }}>Question Text</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      value={question.text} 
                      onChange={(e) => handleUpdateQuestion(qIndex, 'text', e.target.value)} 
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '6px' }}>Time Limit (seconds)</label>
                      <select 
                        className="form-input"
                        value={question.timeLimit}
                        onChange={(e) => handleUpdateQuestion(qIndex, 'timeLimit', parseInt(e.target.value))}
                      >
                        <option value={5}>5 seconds</option>
                        <option value={10}>10 seconds</option>
                        <option value={15}>15 seconds</option>
                        <option value={20}>20 seconds</option>
                        <option value={30}>30 seconds</option>
                        <option value={60}>60 seconds</option>
                        <option value={90}>90 seconds</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '6px' }}>Points Weight</label>
                      <select 
                        className="form-input"
                        value={question.points}
                        onChange={(e) => handleUpdateQuestion(qIndex, 'points', parseInt(e.target.value))}
                      >
                        <option value={500}>500 (Low)</option>
                        <option value={1000}>1000 (Standard)</option>
                        <option value={1200}>1200 (Medium-High)</option>
                        <option value={1500}>1500 (High)</option>
                        <option value={2000}>2000 (Double Points)</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: 'left' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '12px' }}>Answer Options & Correct Answer</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    {question.options.map((option, optIndex) => {
                      const shapes = ['▲', '◆', '●', '■'];
                      return (
                        <div key={optIndex} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <input 
                            type="radio" 
                            name={`correct_${question.id}`} 
                            checked={question.correctOption === optIndex} 
                            onChange={() => handleUpdateQuestion(qIndex, 'correctOption', optIndex)}
                            style={{ width: '20px', height: '20px', cursor: 'pointer', accentColor: 'var(--accent-purple)' }}
                          />
                          <div style={{ display: 'flex', flex: 1, position: 'relative' }}>
                            <div className="option-shape" style={{ 
                              position: 'absolute', 
                              left: '6px', 
                              top: '6px', 
                              bottom: '6px', 
                              width: '32px', 
                              height: '32px', 
                              borderRadius: '6px',
                              background: optIndex === 0 ? 'var(--color-opt-red)' : optIndex === 1 ? 'var(--color-opt-blue)' : optIndex === 2 ? 'var(--color-opt-yellow)' : 'var(--color-opt-green)',
                              color: 'white',
                              fontSize: '1rem'
                            }}>
                              {shapes[optIndex]}
                            </div>
                            <input 
                              type="text" 
                              className="form-input" 
                              style={{ paddingLeft: '50px' }}
                              value={option} 
                              onChange={(e) => handleUpdateOption(qIndex, optIndex, e.target.value)} 
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      )}
    </div>
  );
}
