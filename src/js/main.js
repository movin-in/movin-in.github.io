import { initGA } from './ga.js'
import { loadInitialLanguage, switchLang } from './i18n.js'
import {
  initHamburgerMenu,
  initLanguageMenu,
  initThemeToggle,
  initDownloadLink,
  initGitHubButton,
  updateFooterYear,
  initCookieNotice
} from './ui.js'

// Wait for DOM to be fully loaded before initializing the app
window.addEventListener('DOMContentLoaded', async () => {
  try {
    // Initialize Google Analytics
    initGA('G-PZHVBZFNXT')

    // Load and apply the correct language based on ?lang or localStorage
    await loadInitialLanguage()

    // Initialize UI components
    initHamburgerMenu()          // Mobile nav toggle
    initLanguageMenu(switchLang) // Language dropdown logic
    initThemeToggle()            // Light/dark mode toggle
    initDownloadLink()           // Fetch latest mobile APK link
    updateFooterYear()           // Set current year in footer
    initCookieNotice()           // Initialize cookie notice banner
    initGitHubButton()           // Load GitHub star button after DOM updates
  } catch (err) {
    console.error('Error during app initialization:', err)
  }
})
