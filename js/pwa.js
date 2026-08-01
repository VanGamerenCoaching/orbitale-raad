window.GameFoundation = window.GameFoundation || {};

/**
 * Registers the PWA module.
 */
function registerPwaModule(namespace) {
  /**
   * Handles installation and service worker setup.
   */
  class PwaManager {
    /**
     * Creates a PWA manager.
     */
    constructor(installButton) {
      this.installButton = installButton;
      this.deferredPrompt = null;
    }

    /**
     * Starts PWA listeners.
     */
    init() {
      this.registerServiceWorker();
      this.bindInstallPrompt();
      this.bindInstallButton();
    }

    /**
     * Registers the service worker when supported.
     */
    registerServiceWorker() {
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("./sw.js").catch((error) => {
          console.warn("Service worker registratie is mislukt.", error);
        });
      }
    }

    /**
     * Captures the browser install prompt.
     */
    bindInstallPrompt() {
      window.addEventListener("beforeinstallprompt", (event) => {
        event.preventDefault();
        this.deferredPrompt = event;
        this.showInstallButton();
      });
    }

    /**
     * Connects the install button.
     */
    bindInstallButton() {
      if (!this.installButton) return;

      this.installButton.addEventListener("click", () => this.install());
    }

    /**
     * Shows the install button.
     */
    showInstallButton() {
      if (this.installButton) {
        this.installButton.hidden = false;
      }
    }

    /**
     * Hides the install button.
     */
    hideInstallButton() {
      if (this.installButton) {
        this.installButton.hidden = true;
      }
    }

    /**
     * Opens the native install flow.
     */
    async install() {
      if (!this.deferredPrompt) return;

      this.deferredPrompt.prompt();
      await this.deferredPrompt.userChoice;
      this.deferredPrompt = null;
      this.hideInstallButton();
    }
  }

  namespace.PwaManager = PwaManager;
}

registerPwaModule(window.GameFoundation);
