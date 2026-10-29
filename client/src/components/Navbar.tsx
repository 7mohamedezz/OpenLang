import React from 'react';
import { 
  Sparkles, 
  Flame, 
  Trophy, 
  Settings as SettingsIcon, 
  BookOpen, 
  MessageSquare, 
  Users, 
  ShieldAlert, 
  PhoneCall, 
  GraduationCap, 
  Bookmark, 
  AlertCircle,
  User,
  Cpu
} from 'lucide-react';
import { CEFR, IUserProgress } from '../types';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  progress: IUserProgress | null;
  onSelectLevel: (lvl: CEFR) => void;
  onOpenSettings: () => void;
}

const CEFR_LEVELS: { level: CEFR; color: string; label: string }[] = [
  { level: 'A1', color: '#10b981', label: 'Beginner' },
  { level: 'A2', color: '#06b6d4', label: 'Elementary' },
  { level: 'B1', color: '#3b82f6', label: 'Intermediate' },
  { level: 'B2', color: '#8b5cf6', label: 'Upper-Int' },
  { level: 'C1', color: '#ec4899', label: 'Advanced' },
  { level: 'C2', color: '#f59e0b', label: 'Mastery' },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  progress,
  onSelectLevel,
  onOpenSettings
}) => {
  const currentLvlObj = CEFR_LEVELS.find(l => l.level === progress?.cefrLevel) || CEFR_LEVELS[0];

  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      backdropFilter: 'blur(20px)',
      backgroundColor: 'rgba(9, 13, 22, 0.88)',
      borderBottom: '1px solid var(--border-subtle)',
      padding: '10px 24px',
    }}>
      <div style={{
        maxWidth: 1440,
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        flexWrap: 'wrap'
      }}>
        {/* Brand & Logo */}
        <div 
          onClick={() => setActiveTab('roadmap')}
          style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}
        >
          <div style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 20px rgba(99, 102, 241, 0.4)'
          }}>
            <Sparkles size={22} color="#ffffff" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#ffffff' }}>
                Open<span style={{ color: '#06b6d4' }}>Lang</span>
              </span>
              <span style={{
                fontSize: '0.65rem',
                fontWeight: 700,
                padding: '2px 6px',
                background: 'rgba(99, 102, 241, 0.2)',
                color: '#a5b4fc',
                borderRadius: 6,
                border: '1px solid rgba(99, 102, 241, 0.3)'
              }}>
                A1-C2 AI TUTOR
              </span>
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              Open-Source AI English Teacher
            </div>
          </div>
        </div>

        {/* Center Navigation Tabs with Rich Icons */}
        <nav style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          background: 'rgba(15, 23, 42, 0.7)',
          padding: '4px',
          borderRadius: 14,
          border: '1px solid var(--border-subtle)',
          overflowX: 'auto',
          maxWidth: '100%'
        }}>
          {[
            { id: 'roadmap', label: 'Roadmap', icon: BookOpen },
            { id: 'chat', label: 'Chat', icon: MessageSquare },
            { id: 'roleplay', label: 'Roleplay', icon: Users },
            { id: 'characters', label: 'Characters', icon: Sparkles },
            { id: 'debates', label: 'Debates', icon: ShieldAlert },
            { id: 'call', label: 'Call', icon: PhoneCall },
            { id: 'sentence', label: 'Grammar Lab', icon: GraduationCap },
            { id: 'vocab', label: 'Vocab', icon: Bookmark },
            { id: 'mistakes', label: 'Mistakes', icon: AlertCircle },
            { id: 'settings', label: 'Profile & AI', icon: User },
          ].map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 12px',
                  background: isActive ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.25), rgba(6, 182, 212, 0.2))' : 'transparent',
                  color: isActive ? '#ffffff' : 'var(--text-secondary)',
                  border: isActive ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid transparent',
                  borderRadius: 10,
                  fontSize: '0.84rem',
                  fontWeight: isActive ? 700 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap'
                }}
              >
                <Icon size={15} color={isActive ? '#38bdf8' : 'currentColor'} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Stats & Profile Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* CEFR Level Selector Dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Level:</span>
            <select
              value={progress?.cefrLevel || 'A1'}
              onChange={(e) => onSelectLevel(e.target.value as CEFR)}
              style={{
                backgroundColor: 'rgba(15, 23, 42, 0.95)',
                color: currentLvlObj.color,
                fontWeight: 800,
                fontSize: '0.82rem',
                padding: '6px 10px',
                borderRadius: 8,
                border: `1px solid ${currentLvlObj.color}50`,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              {CEFR_LEVELS.map(l => (
                <option key={l.level} value={l.level} style={{ backgroundColor: '#0f172a', color: '#ffffff' }}>
                  {l.level} — {l.label}
                </option>
              ))}
            </select>
          </div>

          {/* XP Badge */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            background: 'rgba(245, 158, 11, 0.12)',
            padding: '6px 10px',
            borderRadius: 8,
            border: '1px solid rgba(245, 158, 11, 0.25)',
            color: '#fbbf24',
            fontSize: '0.82rem',
            fontWeight: 700
          }}>
            <Trophy size={15} />
            <span>{progress?.xp ?? 0} XP</span>
          </div>

          {/* Daily Streak Flame */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            background: 'rgba(239, 68, 68, 0.12)',
            padding: '6px 10px',
            borderRadius: 8,
            border: '1px solid rgba(239, 68, 68, 0.25)',
            color: '#f87171',
            fontSize: '0.82rem',
            fontWeight: 700
          }}>
            <Flame size={15} />
            <span>{progress?.streakDays ?? 1}d</span>
          </div>

          {/* Profile & Settings Trigger */}
          <button
            onClick={() => setActiveTab('settings')}
            title="Settings, User Profile & AI Model"
            style={{
              background: activeTab === 'settings' ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.3), rgba(6, 182, 212, 0.2))' : 'rgba(255, 255, 255, 0.05)',
              border: activeTab === 'settings' ? '1px solid #6366f1' : '1px solid var(--border-subtle)',
              padding: '7px 12px',
              borderRadius: 8,
              color: activeTab === 'settings' ? '#ffffff' : 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.82rem',
              fontWeight: 600,
              transition: 'all 0.2s ease'
            }}
          >
            <SettingsIcon size={16} />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
};
