// Puts the screens on the pause screen: a row of buttons, and the open screen under it.
import { SCREENS } from './index.js';

export function mountScreens(container, context) {
  const buttons = document.createElement('div');
  buttons.className = 'screen-buttons';
  const screens = SCREENS.map((create) => {
    const screen = create(context);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = screen.label;
    button.addEventListener('click', () => open(button.classList.contains('active') ? null : screen));
    buttons.append(button);
    return Object.assign(screen, { button });
  });
  container.append(buttons, ...screens.map(({ element }) => element));
  container.hidden = !screens.length;

  let current = null;
  // Opens one screen and closes the others. Without one, closes them all.
  function open(screen) {
    current = screen;
    screen?.refresh();
    for (const { button, element } of screens) {
      button.classList.toggle('active', element === screen?.element);
      element.hidden = element !== screen?.element;
    }
  }
  open(null);
  return { refresh: () => current?.refresh() };
}
