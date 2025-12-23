// 📋 FORM GENERATOR WEBSITE CONFIGURATION
// Configured for: https://form-generator-ashy.vercel.app

module.exports = {
    // 👇 YOUR FORM GENERATOR WEBSITE
    baseUrl: 'https://form-generator-ashy.vercel.app',

    // 👇 ALL YOUR FORM GENERATOR PAGES
    pages: [
        {
            name: 'homepage',
            path: '/',
            description: 'Form Generator Homepage'
        },
        {
            name: 'create-form',
            path: '/create',
            description: 'Create New Form'
        },
        {
            name: 'templates',
            path: '/templates',
            description: 'Form Templates'
        },
        {
            name: 'dashboard',
            path: '/dashboard',
            description: 'User Dashboard'
        },
        {
            name: 'forms',
            path: '/forms',
            description: 'My Forms'
        },
        {
            name: 'builder',
            path: '/builder',
            description: 'Form Builder'
        },
        {
            name: 'preview',
            path: '/preview',
            description: 'Form Preview'
        },
        {
            name: 'settings',
            path: '/settings',
            description: 'Settings Page'
        },
        {
            name: 'login',
            path: '/login',
            description: 'Login Page'
        },
        {
            name: 'signup',
            path: '/signup',
            description: 'Sign Up Page'
        }
    ],

    // 👇 SCREENSHOT SETTINGS FOR FORM GENERATOR
    viewport: {
        width: 1920,
        height: 1080
    },

    // 👇 SENSITIVITY SETTINGS (good for form generators)
    threshold: 0.1, // 10% threshold - more sensitive for form layout changes

    // 👇 TIMEOUT SETTINGS
    timeout: 45000, // 45 seconds timeout

    // 👇 ELEMENTS TO HIDE (dynamic content in form generators)
    hideSelectors: [
        '[class*="timestamp"]',
        '[class*="time"]',
        '[class*="date"]',
        '[class*="auto-save"]',
        '[class*="live-preview"]',
        '[class*="real-time"]',
        '[class*="notification"]',
        '[class*="alert"]',
        '[class*="popup"]',
        '[class*="modal"]',
        '[class*="toast"]',
        '.form-counter',
        '.user-activity',
        '.online-status',
        '.last-modified',
        '.form-analytics',
        '.visitor-count',
        '.live-responses',
        '.auto-save-indicator'
    ]
};