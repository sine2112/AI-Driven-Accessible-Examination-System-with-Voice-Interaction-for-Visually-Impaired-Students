import { useEffect } from 'react';

const useKeyboardShortcuts = (keymap, isEnabled = true) => {
  useEffect(() => {
    if (!isEnabled) return;

    const handleKeyDown = (event) => {
      const command = keymap[event.key.toUpperCase()];
      if (command) {
        event.preventDefault();
        command();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [keymap, isEnabled]);
};

export default useKeyboardShortcuts;