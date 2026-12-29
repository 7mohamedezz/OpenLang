import React, { useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Flame, 
  Trophy, 
  BookOpen, 
  MessageSquare, 
  Users, 
  ShieldAlert, 
  PhoneCall, 
  GraduationCap, 
  Bookmark, 
  AlertCircle,
  Repeat,
  User,
  Moon,
  Sun
} from 'lucide-react';
import { CEFR, IEnrollment, ILanguage } from '../types';
import { levelColor } from '../theme';
import { normalizeLangTag } from '../utils/lang';
import { SpeechControlBar } from './SpeechControlBar';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  progress: IEnrollment | null;
  languages: ILanguage[];
  activeLanguage: string;
  dueCount?: number;
  supportsModes?: boolean;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onSelectLanguage: (code: string) => void;
  onSelectLevel: (lvl: CEFR) => void;
}

const CEFR_LEVELS: { level: CEFR; label: string }[] = [
  { level: 'A1', label: 'Beginner' },
  { level: 'A2', label: 'Elementary' },
  { level: 'B1', label: 'Intermediate' },
  { level: 'B2', label: 'Upper-Int' },
  { level: 'C1', label: 'Advanced' },
  { level: 'C2', label: 'Mastery' },
];

const TABS = [
  { id: 'roadmap', label: 'Roadmap', icon: BookOpen },
  { id: 'review', label: 'Review', icon: Repeat },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'roleplay', label: 'Roleplay', icon: Users },
  { id: 'characters', label: 'Characters', icon: Sparkles },
  { id: 'debates', label: 'Debates', icon: ShieldAlert },
  { id: 'call', label: 'Call', icon: PhoneCall },
  { id: 'sentence', label: 'Grammar Lab', icon: GraduationCap },
  { id: 'vocab', label: 'Vocabulary', icon: Bookmark },
  { id: 'mistakes', label: 'Mistakes', icon: AlertCircle },
  { id: 'settings', label: 'Profile', icon: User },
];

// Authored per content pack; hidden rather than shown empty when a language has none.
export const MODE_TABS = new Set(['roleplay', 'characters', 'debates', 'call', 'sentence']);

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  progress,
  languages,
  activeLanguage,
  dueCount = 0,
  supportsModes = true,
  theme = 'light',
  onToggleTheme,
  onSelectLanguage,
  onSelectLevel
}) => {
  const mastheadRef = useRef<HTMLElement>(null);
  const activeLanguageName = languages.find(language => language.code === activeLanguage)?.name ?? 'English';
  const tabs = TABS.filter(item => supportsModes || !MODE_TABS.has(item.id));

  useEffect(() => {
    const el = mastheadRef.current;
    if (!el) return;

    const updateHeight = () => {
      const height = Math.ceil(el.getBoundingClientRect().height);
      if (height > 0) {
        document.documentElement.style.setProperty('--masthead-height', `${height}px`);
      }
    };

    updateHeight();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <header ref={mastheadRef} className="masthead">
      <div className="masthead-inner">
        <div className="masthead-top">
          <button
            type="button"
            className="brand"
            onClick={() => setActiveTab('roadmap')}
          >
            <span className="brand-title">Open<em>Lang</em></span>
            <span className="brand-sub">{activeLanguageName}, A1–C2 · open source</span>
          </button>

          <div className="masthead-meta">
            {languages.length > 1 && (
              <div className="masthead-level">
                <label htmlFor="course-language" className="mono">Language</label>
                <select
                  id="course-language"
                  value={activeLanguage}
                  onChange={(e) => onSelectLanguage(e.target.value)}
                >
                  {languages.map(language => (
                    <option key={language.code} value={language.code} lang={normalizeLangTag(language.code)}>
                      {language.nativeName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="masthead-level">
              <label htmlFor="cefr-level" className="mono">Level</label>
              <select
                id="cefr-level"
                value={progress?.cefrLevel || 'A1'}
                onChange={(e) => onSelectLevel(e.target.value as CEFR)}
                style={{ color: levelColor(progress?.cefrLevel) }}
              >
                {CEFR_LEVELS.map(l => (
                  <option key={l.level} value={l.level}>
                    {l.level} · {l.label}
                  </option>
                ))}
              </select>
            </div>

            <dl className="masthead-stat" style={{ margin: 0 }}>
              <dt>Experience</dt>
              <dd style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Trophy size={12} aria-hidden="true" /> {progress?.xp ?? 0} XP
              </dd>
            </dl>

            <dl className="masthead-stat" style={{ margin: 0 }}>
              <dt>Streak</dt>
              <dd style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Flame size={12} aria-hidden="true" /> {progress?.streakDays ?? 1} {progress?.streakDays === 1 ? 'day' : 'days'}
              </dd>
            </dl>

            <SpeechControlBar />

            {onToggleTheme && (
              <div className="masthead-level" style={{ gridColumn: 'auto' }}>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="btn-secondary"
                  aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  style={{ padding: '6px 9px', fontSize: '0.78rem' }}
                >
                  {theme === 'dark' ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
                  {theme === 'dark' ? 'Light' : 'Dark'}
                </button>
              </div>
            )}
          </div>
        </div>

        <nav className="contents" aria-label="Sections">
          {tabs.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id || (item.id === 'roadmap' && activeTab === 'lesson');
            return (
              <button
                key={item.id}
                type="button"
                className="contents-link"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={14} aria-hidden="true" />
                {item.label}
                {item.id === 'review' && dueCount > 0 && (
                  <span className="badge-count" aria-label={`${dueCount} ${dueCount === 1 ? 'word' : 'words'} due for review`}>
                    {dueCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
