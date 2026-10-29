import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Circle, 
  Play, 
  Award, 
  Sparkles, 
  BookOpen, 
  Target, 
  ChevronRight,
  Compass
} from 'lucide-react';
import { ICEFRLevel, ILesson, CEFR, IUserProgress } from '../types';

interface RoadmapViewProps {
  levels: ICEFRLevel[];
  progress: IUserProgress | null;
  onStartLesson: (lesson: ILesson, level: CEFR) => void;
  onSetLevel: (level: CEFR) => void;
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  levels,
  progress,
  onStartLesson,
  onSetLevel
}) => {
  const [selectedLevel, setSelectedLevel] = useState<CEFR>(progress?.cefrLevel || 'A1');

  const currentLevelData = levels.find(l => l.level === selectedLevel) || levels[0];

  // Calculate level completion rate
  const totalLessonsInLevel = currentLevelData?.units.reduce((acc, u) => acc + u.lessons.length, 0) || 1;
  const completedInLevel = currentLevelData?.units.reduce((acc, u) => {
    return acc + u.lessons.filter(l => progress?.completedLessons.includes(l.id)).length;
  }, 0) || 0;
  const completionPercentage = Math.round((completedInLevel / totalLessonsInLevel) * 100);

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 20px' }}>
      {/* Header Banner */}
      <div className="glass-panel" style={{
        padding: '32px',
        marginBottom: 32,
        background: `linear-gradient(135deg, rgba(15, 23, 42, 0.9), rgba(30, 41, 59, 0.7)), radial-gradient(circle at top right, ${currentLevelData?.color}25, transparent 60%)`,
        border: `1px solid ${currentLevelData?.color}35`,
        display: 'flex',
        flexDirection: 'column',
        gap: 20
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span className="badge-level" style={{ backgroundColor: `${currentLevelData?.color}25`, color: currentLevelData?.color, border: `1px solid ${currentLevelData?.color}50` }}>
                {currentLevelData?.level} CEFR
              </span>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                {currentLevelData?.badge}
              </span>
            </div>
            <h1 style={{ fontSize: '2.2rem', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.03em', marginBottom: 8 }}>
              {currentLevelData?.name} English Mastery
            </h1>
            <p style={{ color: 'var(--text-secondary)', maxWidth: 700, fontSize: '1rem', lineHeight: 1.6 }}>
              {currentLevelData?.summary}
            </p>
          </div>

          {/* Level Progress Circle / Metric */}
          <div style={{
            background: 'rgba(15, 23, 42, 0.7)',
            padding: '16px 24px',
            borderRadius: 16,
            border: '1px solid var(--border-subtle)',
            textAlign: 'center',
            minWidth: 160
          }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: currentLevelData?.color }}>
              {completionPercentage}%
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {completedInLevel} / {totalLessonsInLevel} Lessons Done
            </div>
            <div style={{
              width: '100%',
              height: 6,
              background: 'rgba(255, 255, 255, 0.1)',
              borderRadius: 3,
              marginTop: 10,
              overflow: 'hidden'
            }}>
              <div style={{
                height: '100%',
                width: `${completionPercentage}%`,
                background: currentLevelData?.color,
                transition: 'width 0.4s ease'
              }} />
            </div>
          </div>
        </div>

        {/* Target Competencies */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 12,
          paddingTop: 16,
          borderTop: '1px solid var(--border-subtle)'
        }}>
          {currentLevelData?.targetCompetencies.map((comp, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#cbd5e1' }}>
              <Target size={14} color={currentLevelData?.color} style={{ flexShrink: 0 }} />
              <span>{comp}</span>
            </div>
          ))}
        </div>
      </div>

      {/* CEFR Level Tabs */}
      <div style={{
        display: 'flex',
        gap: 8,
        overflowX: 'auto',
        paddingBottom: 8,
        marginBottom: 32
      }}>
        {levels.map(lvl => {
          const isSelected = selectedLevel === lvl.level;
          const isCurrentActive = progress?.cefrLevel === lvl.level;
          return (
            <button
              key={lvl.level}
              onClick={() => {
                setSelectedLevel(lvl.level);
                onSetLevel(lvl.level);
              }}
              style={{
                flex: '1 0 140px',
                padding: '14px 16px',
                borderRadius: 14,
                background: isSelected 
                  ? `linear-gradient(135deg, ${lvl.color}25, rgba(15, 23, 42, 0.9))` 
                  : 'rgba(15, 23, 42, 0.6)',
                border: isSelected ? `2px solid ${lvl.color}` : '1px solid var(--border-subtle)',
                color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s ease',
                position: 'relative'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontWeight: 800, fontSize: '1.1rem', color: lvl.color }}>
                  {lvl.level}
                </span>
                {isCurrentActive && (
                  <span style={{
                    fontSize: '0.65rem',
                    background: lvl.color,
                    color: '#000000',
                    fontWeight: 700,
                    padding: '1px 5px',
                    borderRadius: 4
                  }}>
                    ACTIVE
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{lvl.name}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>
                {lvl.units.length} Units • {lvl.units.reduce((s, u) => s + u.lessons.length, 0)} Lessons
              </div>
            </button>
          );
        })}
      </div>

      {/* Units & Lessons Timeline */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
        {currentLevelData?.units.map(unit => (
          <div key={unit.id} className="glass-panel" style={{ padding: '24px 28px' }}>
            {/* Unit Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: `${currentLevelData.color}20`,
                  color: currentLevelData.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '0.9rem'
                }}>
                  {unit.unitNumber}
                </div>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff' }}>
                    {unit.title}
                  </h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Theme: {unit.theme}
                  </p>
                </div>
              </div>
            </div>

            {/* Lessons Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
              {unit.lessons.map(lesson => {
                const isCompleted = progress?.completedLessons.includes(lesson.id);

                return (
                  <div
                    key={lesson.id}
                    className="glass-panel-interactive"
                    style={{
                      padding: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      borderLeft: isCompleted 
                        ? `4px solid #10b981` 
                        : `4px solid ${currentLevelData.color}`
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {isCompleted ? (
                            <CheckCircle2 size={18} color="#10b981" />
                          ) : (
                            <Circle size={18} color="var(--text-muted)" />
                          )}
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: isCompleted ? '#10b981' : 'var(--text-muted)' }}>
                            {isCompleted ? 'COMPLETED' : 'PRACTICE'}
                          </span>
                        </div>
                        <span style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: '#f59e0b',
                          background: 'rgba(245, 158, 11, 0.1)',
                          padding: '2px 8px',
                          borderRadius: 6
                        }}>
                          +{lesson.xpReward} XP
                        </span>
                      </div>

                      <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#ffffff', marginBottom: 6 }}>
                        {lesson.title}
                      </h4>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.5 }}>
                        {lesson.description}
                      </p>

                      {/* Grammar Spotlight */}
                      <div style={{
                        background: 'rgba(99, 102, 241, 0.08)',
                        padding: '8px 12px',
                        borderRadius: 8,
                        border: '1px solid rgba(99, 102, 241, 0.18)',
                        marginBottom: 12
                      }}>
                        <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#818cf8', textTransform: 'uppercase' }}>
                          Grammar Spotlight
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#e2e8f0', marginTop: 2 }}>
                          {lesson.grammarFocus}
                        </div>
                      </div>

                      {/* Vocabulary Pills */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
                        {lesson.keyVocabulary.map((word, wIdx) => (
                          <span
                            key={wIdx}
                            style={{
                              fontSize: '0.75rem',
                              padding: '2px 8px',
                              background: 'rgba(255, 255, 255, 0.05)',
                              borderRadius: 6,
                              color: '#cbd5e1'
                            }}
                          >
                            {word}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Action Button */}
                    <button
                      onClick={() => onStartLesson(lesson, currentLevelData.level)}
                      className="btn-primary"
                      style={{
                        width: '100%',
                        background: isCompleted 
                          ? 'rgba(16, 185, 129, 0.15)' 
                          : `linear-gradient(135deg, ${currentLevelData.color}, #4f46e5)`,
                        border: isCompleted ? '1px solid rgba(16, 185, 129, 0.3)' : 'none',
                        color: isCompleted ? '#34d399' : '#ffffff'
                      }}
                    >
                      <Play size={16} fill="currentColor" />
                      {isCompleted ? 'Practice Again' : 'Start Lesson Practice'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
