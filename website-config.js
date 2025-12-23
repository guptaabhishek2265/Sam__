// 🌐 FOOD DELIVERY WEBSITE CONFIGURATION
// Configured for: https://food-delievery23.onrender.com

module.exports = {
  // 👇 YOUR FOOD DELIVERY WEBSITE
  baseUrl: 'https://food-delievery23.onrender.com',

  // 👇 ALL YOUR FOOD DELIVERY WEBSITE PAGES
  pages: [
    {
      name: 'signin',
      path: '/signin',
      description: 'Sign In Page'
    },
    {
      name: 'homepage',
      path: '/',
      description: 'Homepage/Landing Page'
    },
    {
      name: 'signup',
      path: '/signup',
      description: 'Sign Up Page'
    },
    {
      name: 'menu',
      path: '/menu',
      description: 'Food Menu Page'
    },
    {
      name: 'cart',
      path: '/cart',
      description: 'Shopping Cart'
    },
    {
      name: 'profile',
      path: '/profile',
      description: 'User Profile'
    },
    {
      name: 'orders',
      path: '/orders',
      description: 'Order History'
    },
    {
      name: 'restaurants',
      path: '/restaurants',
      description: 'Restaurants List'
    },
    {
      name: 'about',
      path: '/about',
      description: 'About Us Page'
    },
    {
      name: 'contact',
      path: '/contact',
      description: 'Contact Page'
    }
  ],

  // 👇 SCREENSHOT SETTINGS FOR FOOD DELIVERY SITE
  viewport: {
    width: 1920,
    height: 1080
  },

  // 👇 SENSITIVITY SETTINGS (good for dynamic food delivery sites)
  threshold: 0.15, // 15% threshold - less sensitive for dynamic content like prices, availability

  // 👇 TIMEOUT SETTINGS (food delivery sites can be slower)
  timeout: 45000, // 45 seconds timeout for slower loading

  // 👇 ELEMENTS TO HIDE (dynamic content in food delivery sites)
  hideSelectors: [
    '[class*="timestamp"]',
    '[class*="time"]',
    '[class*="date"]',
    '[class*="price-update"]',
    '[class*="delivery-time"]',
    '[class*="eta"]',
    '[class*="live"]',
    '[class*="real-time"]',
    '[class*="notification"]',
    '[class*="alert"]',
    '[class*="popup"]',
    '[class*="modal"]',
    '[class*="toast"]',
    '.delivery-tracker',
    '.live-updates',
    '.dynamic-pricing',
    '.availability-status',
    '.order-timer',
    '.live-chat',
    '.chatbot'
  ]
};