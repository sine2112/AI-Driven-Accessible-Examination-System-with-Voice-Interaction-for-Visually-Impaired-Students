import { useEffect, useCallback, useRef } from 'react';

/**
 * Keyboard Navigation Hook for Visually Impaired Students
 *
 * Key Bindings:
 * - R or Space  → Repeat current question (read aloud)
 * - N or →      → Next question
 * - P or ←      → Previous question
 * - 1-4         → Select multiple choice option A-D
 * - T           → Select True
 * - F           → Select False
 * - M           → Start/stop microphone recording
 * - S           → Submit exam (with confirmation)
 * - H           → Help (read all key bindings)
 * - Escape      → Stop current audio
 */

const KEYS = {
  REPEAT: ['r', ' '],           // Repeat question
  NEXT: ['n', 'arrowright'],    // Next question
  PREV: ['p', 'arrowleft'],     // Previous question
  SUBMIT: ['s'],                // Submit exam
  MIC: ['m'],                   // Microphone
  HELP: ['h'],                  // Help
  ESCAPE: ['escape'],           // Stop audio
  OPTIONS: ['1', '2', '3', '4'],// Select options A-D
  TRUE: ['t'],                  // True
  FALSE: ['f'],                 // False
};

const HELP_TEXT = `
  Keyboard Navigation Guide:
  Press R or Space to repeat the current question.
  Press N or Right Arrow to go to the next question.
  Press P or Left Arrow to go to the previous question.
  Press 1 for option A, 2 for option B, 3 for option C, 4 for option D.
  Press T to select True.
  Press F to select False.
  Press M to start or stop microphone recording.
  Press S to submit the exam.
  Press Escape to stop audio.
  Press H to hear these instructions again.
`;

export function useKeyboardNavigation({
  isEnabled = false,
  currentQuestion = null,
  currentIndex = 0,
  totalQuestions = 0,
  answers = {},
  onNext,
  onPrevious,
  onSelectOption,
  onRepeat,
  onToggleMic,
  onSubmit,
  speakFn,
}) {
  const isEnabledRef = useRef(isEnabled);
  const isSpeakingRef = useRef(false);
  const currentQuestionRef = useRef(currentQuestion);
  const answersRef = useRef(answers);

  // Keep refs up to date
  useEffect(() => { isEnabledRef.current = isEnabled; }, [isEnabled]);
  useEffect(() => { currentQuestionRef.current = currentQuestion; }, [currentQuestion]);
  useEffect(() => { answersRef.current = answers; }, [answers]);

  const speak = useCallback((text, priority = false) => {
    if (!speakFn) return;
    if (isSpeakingRef.current && !priority) return;
    isSpeakingRef.current = true;
    speakFn(text, () => { isSpeakingRef.current = false; });
  }, [speakFn]);

  const announceQuestion = useCallback(() => {
    const q = currentQuestionRef.current;
    if (!q) return;

    let text = `Question ${currentIndex + 1} of ${totalQuestions}. `;
    text += q.questionText + '. ';
    text += `This question is worth ${q.marks} marks. `;

    if (q.questionType === 'multiple-choice' && q.options) {
      text += 'Options are: ';
      q.options.forEach((opt, idx) => {
        text += `${String.fromCharCode(65 + idx)}: ${opt}. `;
      });
    } else if (q.questionType === 'true-false') {
      text += 'Answer True or False. Press T for True, F for False. ';
    } else if (q.questionType === 'short-answer') {
      text += 'This is a short answer question. Press M to record your answer. ';
    }

    const currentAnswer = answersRef.current[q.questionID];
    if (currentAnswer) {
      text += `Your current answer is: ${currentAnswer}. `;
    } else {
      text += 'You have not answered this question yet. ';
    }

    speak(text, true);
  }, [currentIndex, totalQuestions, speak]);

  const handleKeyDown = useCallback((e) => {
    if (!isEnabledRef.current) return;

    // Don't interfere with textarea input
    if (
      e.target.tagName === 'TEXTAREA' ||
      e.target.tagName === 'INPUT' ||
      e.target.isContentEditable
    ) {
      return;
    }

    const key = e.key.toLowerCase();

    // Prevent default for space to avoid page scroll
    if (key === ' ') e.preventDefault();

    // ── Repeat Question ──────────────────────────────────
    if (KEYS.REPEAT.includes(key)) {
      speak('Repeating question. ', true);
      setTimeout(announceQuestion, 300);
      if (onRepeat) onRepeat();
      return;
    }

    // ── Next Question ────────────────────────────────────
    if (KEYS.NEXT.includes(key)) {
      if (currentIndex < totalQuestions - 1) {
        speak(`Going to question ${currentIndex + 2}.`, true);
        setTimeout(() => {
          if (onNext) onNext();
        }, 400);
      } else {
        speak('This is the last question. Press S to submit the exam.', true);
      }
      return;
    }

    // ── Previous Question ────────────────────────────────
    if (KEYS.PREV.includes(key)) {
      if (currentIndex > 0) {
        speak(`Going to question ${currentIndex}.`, true);
        setTimeout(() => {
          if (onPrevious) onPrevious();
        }, 400);
      } else {
        speak('This is the first question.', true);
      }
      return;
    }

    // ── Select Multiple Choice Options (1-4) ─────────────
    if (KEYS.OPTIONS.includes(key)) {
      const q = currentQuestionRef.current;
      if (q?.questionType === 'multiple-choice' && q.options) {
        const idx = parseInt(key) - 1;
        if (idx < q.options.length) {
          const selected = q.options[idx];
          speak(`Selected option ${String.fromCharCode(65 + idx)}: ${selected}.`, true);
          if (onSelectOption) onSelectOption(q.questionID, selected);
        }
      }
      return;
    }

    // ── Select True ──────────────────────────────────────
    if (KEYS.TRUE.includes(key)) {
      const q = currentQuestionRef.current;
      if (q?.questionType === 'true-false') {
        speak('Selected True.', true);
        if (onSelectOption) onSelectOption(q.questionID, 'True');
      }
      return;
    }

    // ── Select False ─────────────────────────────────────
    if (KEYS.FALSE.includes(key)) {
      const q = currentQuestionRef.current;
      if (q?.questionType === 'true-false') {
        speak('Selected False.', true);
        if (onSelectOption) onSelectOption(q.questionID, 'False');
      }
      return;
    }

    // ── Toggle Microphone ────────────────────────────────
    if (KEYS.MIC.includes(key)) {
      speak('Toggling microphone.', true);
      if (onToggleMic) onToggleMic();
      return;
    }

    // ── Submit Exam ──────────────────────────────────────
    if (KEYS.SUBMIT.includes(key)) {
      const answered = Object.keys(answersRef.current).length;
      const unanswered = totalQuestions - answered;
      speak(
        `Submit exam. You have answered ${answered} of ${totalQuestions} questions. ${unanswered > 0 ? `${unanswered} questions unanswered.` : 'All questions answered.'} Press S again to confirm.`,
        true
      );
      if (onSubmit) onSubmit();
      return;
    }

    // ── Help ─────────────────────────────────────────────
    if (KEYS.HELP.includes(key)) {
      speak(HELP_TEXT, true);
      return;
    }

    // ── Escape (Stop audio) ──────────────────────────────
    if (KEYS.ESCAPE.includes(key)) {
      window.speechSynthesis?.cancel();
      isSpeakingRef.current = false;
      return;
    }
  }, [
    currentIndex,
    totalQuestions,
    announceQuestion,
    speak,
    onNext,
    onPrevious,
    onSelectOption,
    onToggleMic,
    onSubmit,
    onRepeat,
  ]);

  // Attach / detach event listener
  useEffect(() => {
    if (!isEnabled) return;
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEnabled, handleKeyDown]);

  // Auto-announce when question changes
  useEffect(() => {
    if (!isEnabled || !currentQuestion) return;
    const timer = setTimeout(announceQuestion, 600);
    return () => clearTimeout(timer);
  }, [isEnabled, currentIndex, currentQuestion, announceQuestion]);

  return { announceQuestion };
}