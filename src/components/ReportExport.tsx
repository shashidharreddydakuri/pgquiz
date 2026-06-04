import type { Player, Quiz } from '../types/quiz';
import { jsPDF } from 'jspdf';
import { Download, FileText, Home } from 'lucide-react';

interface ReportExportProps {
  quiz: Quiz;
  players: Player[];
  onBackToMenu: () => void;
}

export default function ReportExport({ quiz, players, onBackToMenu }: ReportExportProps) {
  // Sort players by score descending
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const totalPlayers = players.length;
  const totalQuestions = quiz.questions.length;

  // Calculate generic stats
  const getAverageScore = () => {
    if (totalPlayers === 0) return 0;
    const sum = players.reduce((acc, curr) => acc + curr.score, 0);
    return Math.round(sum / totalPlayers);
  };

  const getAccuracyRate = () => {
    if (totalPlayers === 0 || totalQuestions === 0) return 0;
    let totalCorrect = 0;
    
    players.forEach(p => {
      Object.values(p.answers).forEach(ans => {
        if (ans.isCorrect) totalCorrect++;
      });
    });

    const totalPossibleAnswers = totalPlayers * totalQuestions;
    return Math.round((totalCorrect / totalPossibleAnswers) * 100);
  };

  const averageScore = getAverageScore();
  const accuracyRate = getAccuracyRate();

  // PDF Generation using jsPDF
  const generatePdfReport = () => {
    const doc = new jsPDF();
    const margin = 20;
    let y = 25;

    // Header styling
    doc.setFillColor(18, 19, 48); // Deep blue theme accent
    doc.rect(0, 0, 220, 45, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("pgquiz Performance Report", margin, 20);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(160, 174, 192);
    doc.text(`Quiz: ${quiz.title}`, margin, 28);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, margin, 35);

    // Metadata Stats Panel
    y = 60;
    doc.setFillColor(245, 247, 250);
    doc.roundedRect(margin, y, 170, 30, 3, 3, "F");

    doc.setTextColor(50, 50, 50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("TOTAL PLAYERS", margin + 10, y + 12);
    doc.text("AVERAGE SCORE", margin + 65, y + 12);
    doc.text("AVG ACCURACY", margin + 120, y + 12);

    doc.setFontSize(16);
    doc.setTextColor(139, 92, 246); // Accent purple
    doc.text(`${totalPlayers}`, margin + 10, y + 23);
    doc.text(`${averageScore} pts`, margin + 65, y + 23);
    doc.text(`${accuracyRate}%`, margin + 120, y + 23);

    // Player Standings Table
    y = 110;
    doc.setTextColor(18, 19, 48);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Player Standings", margin, y);

    y += 10;
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.5);
    doc.line(margin, y, 190, y);

    // Table Header
    y += 8;
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text("Rank", margin + 2, y);
    doc.text("Name", margin + 25, y);
    doc.text("Score", margin + 95, y);
    doc.text("Correct", margin + 130, y);
    doc.text("Accuracy", margin + 155, y);

    y += 4;
    doc.line(margin, y, 190, y);
    
    // Table Rows
    doc.setFont("helvetica", "normal");
    doc.setTextColor(50, 50, 50);
    
    sortedPlayers.forEach((player, idx) => {
      y += 10;

      // Handle page break
      if (y > 275) {
        doc.addPage();
        y = 20;
        // Table Header again on new page
        doc.setFont("helvetica", "bold");
        doc.text("Rank", margin + 2, y);
        doc.text("Name", margin + 25, y);
        doc.text("Score", margin + 95, y);
        doc.text("Correct", margin + 130, y);
        doc.text("Accuracy", margin + 155, y);
        y += 4;
        doc.line(margin, y, 190, y);
        y += 10;
        doc.setFont("helvetica", "normal");
      }

      // Count correct answers for this player
      const correctCount = Object.values(player.answers).filter(ans => ans.isCorrect).length;
      const accuracyPercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

      doc.setFont("helvetica", idx < 3 ? "bold" : "normal");
      doc.text(`#${idx + 1}`, margin + 2, y);
      doc.text(`${player.avatar} ${player.name}`, margin + 25, y);
      doc.text(`${player.score} pts`, margin + 95, y);
      doc.text(`${correctCount} / ${totalQuestions}`, margin + 130, y);
      doc.text(`${accuracyPercent}%`, margin + 155, y);
      
      doc.setDrawColor(240, 240, 240);
      doc.line(margin, y + 3, 190, y + 3);
    });

    // Save File
    const quizSlug = quiz.title.toLowerCase().replace(/[^a-z0-9]/g, '_');
    doc.save(`pgquiz_report_${quizSlug}.pdf`);
  };

  return (
    <div className="app-container" style={{ padding: '40px', maxWidth: '900px' }}>
      
      {/* Top action header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }} className="no-print">
        <button className="btn btn-secondary" onClick={onBackToMenu}>
          <Home size={16} /> Exit to Menu
        </button>
        <h1 style={{ fontSize: '2rem', margin: 0 }}>Game Performance Report</h1>
        <button className="btn btn-primary" onClick={generatePdfReport}>
          <Download size={16} /> Download PDF
        </button>
      </div>

      {/* Grid containing summary statistics */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', marginBottom: '32px' }}>
        
        <div className="glass-panel" style={{ padding: '24px', textAlign: 'center' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>Connected Players</span>
          <div style={{ fontSize: '2.5rem', fontWeight: 800, marginTop: '8px', color: 'var(--accent-cyan)' }}>
            {totalPlayers}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', textAlign: 'center' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>Average Score</span>
          <div style={{ fontSize: '2.5rem', fontWeight: 800, marginTop: '8px', color: 'var(--accent-purple)' }}>
            {averageScore} <span style={{ fontSize: '1rem', fontWeight: 'normal', color: 'var(--color-text-secondary)' }}>pts</span>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', textAlign: 'center' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>Lobby Accuracy</span>
          <div style={{ fontSize: '2.5rem', fontWeight: 800, marginTop: '8px', color: 'var(--color-opt-green)' }}>
            {accuracyRate}%
          </div>
        </div>

      </div>

      {/* Main Score sheet table list */}
      <div className="glass-panel" style={{ padding: '32px', overflowX: 'auto' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '20px', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FileText size={20} style={{ color: 'var(--accent-purple)' }} /> Player Standings Table
        </h2>

        {totalPlayers === 0 ? (
          <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: '40px 0' }}>No players joined this game.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--glass-border)', color: 'var(--color-text-secondary)' }}>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Rank</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Player</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Score</th>
                <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'center' }}>Correct Answers</th>
                <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'center' }}>Accuracy</th>
              </tr>
            </thead>
            <tbody>
              {sortedPlayers.map((player, idx) => {
                const correctCount = Object.values(player.answers).filter(ans => ans.isCorrect).length;
                const accuracyPercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
                
                let highlightStyle = {};
                if (idx === 0) highlightStyle = { color: '#ffd700', fontWeight: 'bold' };
                else if (idx === 1) highlightStyle = { color: '#c0c0c0', fontWeight: 'bold' };
                else if (idx === 2) highlightStyle = { color: '#cd7f32', fontWeight: 'bold' };

                return (
                  <tr key={player.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', transition: 'background 0.2s ease' }} className="glass-card">
                    <td style={{ padding: '16px', fontWeight: 700, ...highlightStyle }}>
                      #{idx + 1}
                    </td>
                    <td style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '1.25rem' }}>{player.avatar}</span>
                      <span style={{ fontWeight: 600 }}>{player.name}</span>
                    </td>
                    <td style={{ padding: '16px', fontWeight: 'bold' }}>
                      {player.score} <span style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', fontWeight: 'normal' }}>pts</span>
                    </td>
                    <td style={{ padding: '16px', textAlign: 'center', fontWeight: 600 }}>
                      <span style={{ color: 'var(--color-opt-green)' }}>{correctCount}</span> / {totalQuestions}
                    </td>
                    <td style={{ padding: '16px', textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'rgba(255,255,255,0.04)', padding: '4px 10px', borderRadius: '20px', fontSize: '0.9rem', fontWeight: 'bold' }}>
                        {accuracyPercent}%
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

    </div>
  );
}
