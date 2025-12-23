# Visual Regression Testing Suite

A comprehensive visual regression testing framework built with Playwright for automated UI testing and change detection across web applications.

## 🎯 Features

- **Multi-Website Support**: Test any website with configurable settings
- **Authentication Testing**: Login and capture authenticated pages
- **Multi-User Role Testing**: Test different user roles and permissions
- **Comprehensive Reporting**: Detailed HTML and JSON reports
- **Diff Image Generation**: Visual highlighting of changes
- **Food Delivery Optimized**: Special configurations for dynamic content
- **Form Generator Support**: Optimized for form-based applications

## 🚀 Quick Start

### Installation

```bash
# Clone the repository
git clone https://github.com/guptaabhishek2265/Sam__.git
cd Sam__/visual-regression-demo

# Install dependencies
npm install

# Install Playwright browsers
npx playwright install
```

### Basic Usage

```bash
# Test a simple comparison (demo)
npx playwright test tests/customTest.spec.js

# Test all pages of a website
npx playwright test tests/allPagesVisualTest.spec.js

# Test food delivery website
npx playwright test tests/foodDeliveryAllPagesTest.spec.js

# Test with authentication
npx playwright test tests/loginAndCaptureDashboard.spec.js
```

## 📁 Project Structure

```
visual-regression-demo/
├── tests/                          # Test files
│   ├── customTest.spec.js          # Demo test (HTML files)
│   ├── allPagesVisualTest.spec.js  # Multi-page testing
│   ├── foodDeliveryAllPagesTest.spec.js # Food delivery optimized
│   ├── loginAndCaptureDashboard.spec.js # Authentication testing
│   └── multiUserRoleVisualTest.spec.js  # Multi-user testing
├── baselines/                      # Reference screenshots
├── current/                        # Current test screenshots
├── diffs/                         # Difference images
├── reports/                       # Test reports
├── test-pages/                    # Demo HTML files
│   ├── baseline.html              # Blue button demo
│   └── current.html               # Red button demo
├── website-config.js              # Website configuration
├── form-generator-config.js       # Form generator config
└── package.json                   # Dependencies and scripts
```

## 🔧 Configuration

### Website Configuration

Edit `website-config.js` to test your own website:

```javascript
module.exports = {
  baseUrl: 'https://your-website.com',
  pages: [
    { name: 'homepage', path: '/', description: 'Homepage' },
    { name: 'about', path: '/about', description: 'About Page' },
    // Add more pages...
  ],
  viewport: { width: 1920, height: 1080 },
  threshold: 0.1, // 10% difference threshold
  timeout: 30000  // 30 seconds timeout
};
```

### Authentication Testing

Update login credentials in test files:

```javascript
const LOGIN_CREDENTIALS = {
  email: 'your-email@example.com',
  password: 'your-password'
};
```

## 🧪 Available Tests

### 1. Custom Demo Test
```bash
npx playwright test tests/customTest.spec.js
```
- Compares two HTML files (blue vs red button)
- Demonstrates visual difference detection
- Perfect for learning how the system works

### 2. All Pages Test
```bash
npx playwright test tests/allPagesVisualTest.spec.js
```
- Tests multiple pages of any website
- Configurable page list
- Comprehensive reporting

### 3. Food Delivery Test
```bash
npx playwright test tests/foodDeliveryAllPagesTest.spec.js
```
- Optimized for food delivery websites
- Handles dynamic pricing, availability
- Tests 25+ food delivery specific pages

### 4. Authentication Test
```bash
npx playwright test tests/loginAndCaptureDashboard.spec.js
```
- Logs in with credentials
- Captures authenticated pages
- Tests user dashboard areas

### 5. Multi-User Role Test
```bash
npx playwright test tests/multiUserRoleVisualTest.spec.js
```
- Tests different user roles (admin, user, premium)
- Compares dashboards across user types
- Comprehensive role-based testing

## 📊 Understanding Results

### Test Output
- ✅ **No Changes**: Page looks identical to baseline
- ❌ **Changes Detected**: Visual differences found
- 🆕 **New Baseline**: First time testing (baseline created)
- 💥 **Error**: Failed to capture or compare

### Generated Files
- **baselines/**: Reference screenshots (commit these)
- **current/**: Latest screenshots (temporary)
- **diffs/**: Highlighted differences (review these)
- **reports/**: Detailed JSON/HTML reports

## 🎯 Use Cases

### 1. Continuous Integration
```yaml
# GitHub Actions example
- name: Visual Regression Tests
  run: |
    npm install
    npx playwright install
    npx playwright test tests/allPagesVisualTest.spec.js
```

### 2. Pre-Deployment Testing
```bash
# Before deploying changes
npx playwright test tests/foodDeliveryAllPagesTest.spec.js
```

### 3. Cross-Browser Testing
```bash
# Test on different browsers
npx playwright test --project=chromium
npx playwright test --project=firefox
npx playwright test --project=webkit
```

## 🔍 Troubleshooting

### Common Issues

1. **Timeout Errors**
   - Increase timeout in config
   - Check website availability
   - Verify network connection

2. **Login Failures**
   - Update credentials in test files
   - Check for captcha/2FA requirements
   - Verify login form selectors

3. **False Positives**
   - Adjust threshold settings
   - Hide dynamic content in CSS
   - Use more specific selectors

### Debug Mode
```bash
# Run with debug info
npx playwright test --debug tests/customTest.spec.js

# Run headed (see browser)
npx playwright test --headed tests/allPagesVisualTest.spec.js
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Add your improvements
4. Test thoroughly
5. Submit a pull request

## 📝 License

This project is open source and available under the [MIT License](LICENSE).

## 🔗 Links

- **Repository**: https://github.com/guptaabhishek2265/Sam__
- **Playwright Documentation**: https://playwright.dev/
- **Visual Testing Guide**: https://playwright.dev/docs/test-screenshots

## 📞 Support

For questions or issues:
1. Check the troubleshooting section
2. Review test output and logs
3. Open an issue on GitHub
4. Include screenshots and error messages

---

**Happy Testing! 🎉**

Built with ❤️ using Playwright and Node.js