import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  Circle, 
  Play, 
  Target,
} from 'lucide-react';
import { ICEFRLevel, ILesson, CEFR, IEnrollment } from '../types';
import { levelColor } from '../theme';
import { LangText } from './LangText';

interface RoadmapViewProps {
  levels: ICEFRLevel[];
  progress: IEnrollment | null;
  language?: string;
  languageName: string;
  onStartLesson: (lesson: ILesson, level: CEFR) => void;
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  levels,
  progress,
  language,
  languageName,
  onStartLesson
}) => {
  const [selectedLevel, setSelectedLevel] = useState<CEFR>(progress?.cefrLevel || 'A1');

  useEffect(() => {
    if (progress?.cefrLevel) setSelectedLevel(progress.cefrLevel);
  }, [progress?.cefrLevel]);

  const currentLevelData = levels.find(l => l.level === selectedLevel) || levels[0];
  const accent = levelColor(currentLevelData?.level);

  const totalLessonsInLevel = currentLevelData?.units.reduce((acc, u) => acc + u.lessons.length, 0) || 1;
  const completedInLevel = currentLevelData?.units.reduce((acc, u) => {
    return acc + u.lessons.filter(l => progress?.completedLessons.includes(l.id)).length;
  }, 0) || 0;
  const completionPercentage = Math.round((completedInLevel / totalLessonsInLevel) * 100);
  const reviewedInLevel = currentLevelData?.units.reduce((acc, u) => {
    return acc + u.lessons.filter(l => l.contentStatus === 'reviewed').length;
  }, 0) || 0;
  const nextLesson = currentLevelData?.units
    .flatMap(u => u.lessons)
    .find(l => l.contentStatus === 'reviewed' && !progress?.completedLessons.includes(l.id));

  return (
    <div className="page">
      <div className="page-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 28 }}>
        <div style={{ flex: '1 1 480px' }}>
          <div className="kicker" style={{ color: accent }}>
            {currentLevelData?.level} · {currentLevelData?.badge}
          </div>
          <h1 className="page-title">{currentLevelData?.name} {languageName}</h1>
          <p className="page-lede">{currentLevelData?.summary}</p>
          {nextLesson && (
            <div style={{ marginTop: 18, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => onStartLesson(nextLesson, currentLevelData.level)}
              >
                <Play size={14} fill="currentColor" aria-hidden="true" />
                {completedInLevel > 0 ? 'Continue' : 'Start'}: Lesson {nextLesson.order} — {nextLesson.title}
              </button>
            </div>
          )}
        </div>

        <div style={{ minWidth: 190, borderLeft: '1px solid var(--rule)', paddingLeft: 22 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '2.4rem', fontWeight: 500, lineHeight: 1, color: accent }}>
            {completionPercentage}<span style={{ fontSize: '1rem' }}>%</span>
          </div>
          <div className="mono" style={{ marginTop: 6 }}>
            {completedInLevel} of {totalLessonsInLevel} lessons complete
          </div>
          <div className="meter" style={{ marginTop: 10 }}>
            <span style={{ width: `${completionPercentage}%`, background: accent }} />
          </div>
        </div>
      </div>

      {/* Level index */}
      <div
        role="tablist"
        aria-label="CEFR levels"
        style={{ display: 'flex', gap: 0, overflowX: 'auto', overflowY: 'hidden', borderBottom: '1px solid var(--rule)', marginBottom: 36 }}
      >
        {levels.map(lvl => {
          const isSelected = selectedLevel === lvl.level;
          const isCurrentActive = progress?.cefrLevel === lvl.level;
          const color = levelColor(lvl.level);
          const totalInLvl = lvl.units.reduce((s, u) => s + u.lessons.length, 0);
          const reviewedInLvl = lvl.units.reduce((s, u) => s + u.lessons.filter(l => l.contentStatus === 'reviewed').length, 0);
          const doneInLvl = lvl.units.reduce((s, u) => s + u.lessons.filter(l => progress?.completedLessons.includes(l.id)).length, 0);
          return (
            <button
              key={lvl.level}
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedLevel(lvl.level)}
              style={{
                flex: '1 0 132px',
                padding: '14px 16px 13px',
                background: 'transparent',
                border: 0,
                borderBottom: isSelected ? `2px solid ${color}` : '2px solid transparent',
                color: isSelected ? 'var(--ink)' : 'var(--ink-3)',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.95rem', fontWeight: 500, color: isSelected ? color : 'var(--ink-3)' }}>
                  {lvl.level}
                </span>
                {isCurrentActive ? (
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--accent-ink)' }}>
                    you are here
                  </span>
                ) : reviewedInLvl === 0 ? (
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--ink-4)' }}>
                    draft
                  </span>
                ) : null}
              </div>
              <div style={{ fontSize: '0.84rem', fontWeight: isSelected ? 600 : 400, marginTop: 3 }}>{lvl.name}</div>
              <div className="mono" style={{ marginTop: 2, fontSize: '0.68rem' }}>
                {reviewedInLvl > 0
                  ? `${doneInLvl}/${totalInLvl} done · ${lvl.units.length} units`
                  : `${lvl.units.length} units · ${totalInLvl} lessons`}
              </div>
            </button>
          );
        })}
      </div>

      {/* Can-do statements */}
      {currentLevelData?.targetCompetencies?.length > 0 && (
        <div style={{ border: '1px solid var(--rule)', padding: '18px 22px', marginBottom: 40, background: 'var(--paper-2)' }}>
          <div className="mono" style={{ marginBottom: 8 }}>At the end of this level you can</div>
          <ul style={{ listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '6px 24px' }}>
            {currentLevelData.targetCompetencies.map((comp, idx) => (
              <li key={idx} style={{ display: 'flex', gap: 9, fontSize: '0.88rem', color: 'var(--ink-2)', lineHeight: 1.5 }}>
                <Target size={13} style={{ flexShrink: 0, marginTop: 4, color: accent }} aria-hidden="true" />
                <span>{comp}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Draft level notice */}
      {currentLevelData && reviewedInLevel === 0 && (
        <div className="glass-panel" style={{ padding: '16px 20px', marginBottom: 40, borderLeft: '3px solid var(--accent)' }}>
          <div className="mono" style={{ color: 'var(--accent-ink)', marginBottom: 4 }}>Draft level</div>
          <p style={{ color: 'var(--ink-2)', fontSize: '0.9rem' }}>
            {currentLevelData.level} is a roadmap outline — its lessons need authoring and review before they can be started.
          </p>
          <button type="button" className="btn-secondary" style={{ marginTop: 12 }} onClick={() => setSelectedLevel('A1')}>
            Open reviewed A1 lessons
          </button>
        </div>
      )}

      {/* Units */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 52 }}>
        {currentLevelData?.units.map(unit => (
          <section key={unit.id}>
            <div className="section-head">
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: accent }}>
                  Unit {unit.unitNumber}
                </span>
                <h2 className="section-title">{unit.title}</h2>
              </div>
              <span className="mono">
                {unit.lessons.filter(lesson => progress?.completedLessons.includes(lesson.id)).length}/{unit.lessons.length} complete · {unit.theme}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(330px, 100%), 1fr))', gap: 18 }}>
              {unit.lessons.map(lesson => {
                const isCompleted = progress?.completedLessons.includes(lesson.id);

                const isReviewed = lesson.contentStatus === 'reviewed';
                const isAuthored = lesson.contentStatus === 'authored';

                return (
                  <article
                    key={lesson.id}
                    className={isReviewed ? 'glass-panel-interactive' : 'glass-panel'}
                    style={{
                      padding: '20px 22px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      borderLeft: `3px solid ${isCompleted ? 'var(--green)' : accent}`,
                      opacity: isReviewed ? 1 : 0.82,
                      cursor: isReviewed ? 'default' : 'default'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: isCompleted ? 'var(--green)' : 'var(--ink-3)' }}>
                          {isCompleted ? <CheckCircle2 size={13} aria-hidden="true" /> : <Circle size={13} aria-hidden="true" />}
                          {isCompleted ? 'complete' : isReviewed ? 'ready to study' : isAuthored ? 'authored · needs review' : 'preview · draft'}
                        </span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--gold)' }}>
                          +{lesson.xpReward} XP
                        </span>
                      </div>

                      <div className="mono" style={{ fontSize: '0.65rem', color: accent, marginBottom: 4 }}>
                        Lesson {lesson.order}
                      </div>
                      <h3 style={{ fontSize: '1.18rem', fontWeight: 600, marginBottom: 6 }}>
                        {lesson.title}
                      </h3>
                      <p style={{ fontSize: '0.87rem', color: 'var(--ink-2)', marginBottom: 14, lineHeight: 1.55 }}>
                        {lesson.description}
                      </p>

                      <div style={{ borderLeft: '2px solid var(--accent)', paddingLeft: 10, marginBottom: 14 }}>
                        <div className="mono" style={{ fontSize: '0.64rem', color: 'var(--accent-ink)' }}>Grammar</div>
                        <div style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: '0.92rem', color: 'var(--ink-2)', marginTop: 1 }}>
                          {lesson.grammarFocus}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 18 }}>
                        {lesson.keyVocabulary.map((word, wIdx) => (
                          <LangText key={wIdx} lang={language} className="chip" style={{ fontSize: '0.72rem', padding: '2px 7px' }}>
                            {word}
                          </LangText>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => onStartLesson(lesson, currentLevelData.level)}
                      disabled={!isReviewed}
                      className={isCompleted ? 'btn-secondary' : 'btn-primary'}
                      style={{ width: '100%', opacity: isReviewed ? 1 : 0.55, cursor: isReviewed ? 'pointer' : 'not-allowed' }}
                      title={isReviewed ? undefined : 'This lesson is a draft and is not ready to study yet.'}
                    >
                      <Play size={14} fill="currentColor" aria-hidden="true" />
                      {isCompleted ? 'Practise again' : isReviewed ? 'Start lesson' : isAuthored ? 'Needs review' : 'Draft · not ready'}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
