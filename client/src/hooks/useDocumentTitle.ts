import { useEffect } from 'react';

const VIEW_TITLES: Record<string, string> = {
  roadmap: 'Roadmap',
  lesson: 'Lesson',
  review: 'Review',
  chat: 'Chat',
  roleplay: 'Roleplay',
  characters: 'Characters',
  debates: 'Debates',
  call: 'Call',
  sentence: 'Grammar Lab',
  vocab: 'Vocabulary',
  mistakes: 'Mistakes',
  settings: 'Profile'
};

export function formatDocumentTitle(
  activeTab: string,
  languageName?: string,
  lessonTitle?: string
): string {
  const trimmedLesson = lessonTitle?.trim();
  const section =
    activeTab === 'lesson' && trimmedLesson
      ? trimmedLesson
      : (VIEW_TITLES[activeTab] ?? 'Roadmap');
  const trimmedLanguage = languageName?.trim();

  return trimmedLanguage
    ? `${section} - ${trimmedLanguage} | OpenLang`
    : `${section} | OpenLang`;
}

export function useDocumentTitle(
  activeTab: string,
  languageName?: string,
  lessonTitle?: string
): void {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = formatDocumentTitle(activeTab, languageName, lessonTitle);
  }, [activeTab, languageName, lessonTitle]);
}
