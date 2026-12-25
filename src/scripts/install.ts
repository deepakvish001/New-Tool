/** Shows the buttons marked data-install when this browser can install the site, and asks when one is pressed. */
export function installButton() {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-install]');
  const show = (on: boolean) => buttons.forEach((b) => (b.hidden = !on));
  let ask: any = null;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    ask = e;
    show(true);
  });
  addEventListener('appinstalled', () => show(false));
  buttons.forEach((b) =>
    b.addEventListener('click', async () => {
      await ask?.prompt();
      show(false);
    }),
  );
}
