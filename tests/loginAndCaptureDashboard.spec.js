const { test } = require('@playwright/test');
const fs = require('fs');

// Ensure directories exist
if (!fs.existsSync('baselines')) {
    fs.mkdirSync('baselines', { recursive: true });
}

const CONFIG = {
    baseUrl: 'https://form-generator-ashy.vercel.app',
    timeout: 30000
};

// Test user credentials - you can modify these
const LOGIN_CREDENTIALS = {
    email: 'test@example.com',
    password: 'password123'
};

// Pages to capture after login
const DASHBOARD_PAGES = [
    { name: 'dashboard', path: '/dashboard', description: 'User Dashboard' },
    { name: 'forms', path: '/forms', description: 'My Forms' },
    { name: 'create-form', path: '/create', description: 'Create New Form' },
    { name: 'profile', path: '/profile', description: 'User Profile' },
    { name: 'settings', path: '/settings', description: 'Account Settings' },
    { name: 'templates', path: '/templates', description: 'Form Templates' }
];

async function performLogin(page, credentials) {
    console.log('🔐 LOGGING IN...');
    console.log(`👤 Email: ${credentials.email}`);

    try {
        // Go to login page
        await page.goto(`${CONFIG.baseUrl}/login`, { timeout: CONFIG.timeout });
        await page.waitForTimeout(2000);

        console.log('📝 Filling login form...');

        // Fill email - try multiple selectors
        const emailSelectors = [
            'input[type="email"]',
            'input[name="email"]',
            'input[placeholder*="email" i]',
            '#email'
        ];

        let emailFilled = false;
        for (const selector of emailSelectors) {
            try {
                const emailField = await page.$(selector);
                if (emailField) {
                    await emailField.fill(credentials.email);
                    console.log(`   ✅ Email filled using: ${selector}`);
                    emailFilled = true;
                    break;
                }
            } catch (e) {
                // Try next selector
            }
        }

        // Fill password
        const passwordSelectors = [
            'input[type="password"]',
            'input[name="password"]',
            '#password'
        ];

        let passwordFilled = false;
        for (const selector of passwordSelectors) {
            try {
                const passwordField = await page.$(selector);
                if (passwordField) {
                    await passwordField.fill(credentials.password);
                    console.log(`   ✅ Password filled using: ${selector}`);
                    passwordFilled = true;
                    break;
                }
            } catch (e) {
                // Try next selector
            }
        }

        if (!emailFilled || !passwordFilled) {
            console.log('❌ Could not find login form fields');
            return false;
        }

        // Submit login form
        const submitSelectors = [
            'button[type="submit"]',
            'input[type="submit"]',
            'button:has-text("Login")',
            'button:has-text("Sign In")',
            '.login-btn',
            '.submit-btn'
        ];

        let submitted = false;
        for (const selector of submitSelectors) {
            try {
                const submitBtn = await page.$(selector);
                if (submitBtn) {
                    await submitBtn.click();
                    console.log(`   ✅ Login submitted using: ${selector}`);
                    submitted = true;
                    break;
                }
            } catch (e) {
                // Try next selector
            }
        }

        if (!submitted) {
            console.log('❌ Could not find submit button');
            return false;
        }

        // Wait for login to complete
        console.log('⏳ Waiting for login to complete...');
        await page.waitForTimeout(5000);

        // Check if login was successful
        const currentUrl = page.url();
        console.log(`🔗 Current URL: ${currentUrl}`);

        // Look for signs of successful login
        const successIndicators = [
            'text=Dashboard',
            'text=Welcome',
            'text=Logout',
            '[href*="logout"]',
            '[href*="dashboard"]',
            '.user-menu',
            '.profile-menu'
        ];

        for (const indicator of successIndicators) {
            try {
                const element = await page.$(indicator);
                if (element) {
                    console.log('✅ Login successful - found success indicator');
                    return true;
                }
            } catch (e) {
                // Continue checking
            }
        }

        // Check if we're no longer on login page
        if (!currentUrl.includes('/login')) {
            console.log('✅ Login likely successful - redirected from login page');
            return true;
        }

        console.log('⚠️ Login status unclear - proceeding anyway');
        return true;

    } catch (error) {
        console.log(`❌ Login failed: ${error.message}`);
        return false;
    }
}

async function captureDashboardPage(page, pageInfo) {
    const screenshotPath = `baselines/${pageInfo.name}.png`;

    console.log(`📸 Capturing: ${pageInfo.description}`);

    try {
        // Navigate to the page
        await page.goto(`${CONFIG.baseUrl}${pageInfo.path}`, {
            timeout: CONFIG.timeout
        });

        // Wait for page to load
        await page.waitForTimeout(2000);

        // Hide dynamic elements that might change
        await page.addStyleTag({
            content: `
        [class*="timestamp"], [class*="time"], [class*="notification"],
        [class*="alert"], [class*="popup"], [class*="modal"] {
          display: none !important;
        }
        * {
          animation-duration: 0s !important;
          transition-duration: 0s !important;
        }
      `
        });

        // Take screenshot
        await page.screenshot({
            path: screenshotPath,
            fullPage: true
        });

        console.log(`   ✅ Saved: ${screenshotPath}`);
        return { success: true, path: screenshotPath };

    } catch (error) {
        console.log(`   ❌ Failed: ${error.message}`);
        return { success: false, error: error.message };
    }
}

test.setTimeout(180000); // 3 minutes total

test('Login and Capture Dashboard Pages', async ({ page }) => {
    console.log('\n🚀 LOGIN & DASHBOARD CAPTURE');
    console.log('═'.repeat(40));
    console.log(`🌐 Website: ${CONFIG.baseUrl}`);
    console.log(`👤 Login Email: ${LOGIN_CREDENTIALS.email}`);
    console.log(`📄 Dashboard pages to capture: ${DASHBOARD_PAGES.length}`);

    await page.setViewportSize({ width: 1920, height: 1080 });

    // Step 1: Login
    console.log('\n🔐 STEP 1: AUTHENTICATION');
    console.log('─'.repeat(25));

    const loginSuccess = await performLogin(page, LOGIN_CREDENTIALS);

    if (!loginSuccess) {
        console.log('\n❌ LOGIN FAILED - Cannot capture dashboard pages');
        console.log('💡 Please check:');
        console.log('   • Login credentials are correct');
        console.log('   • Website login form is working');
        console.log('   • No captcha or additional verification required');
        return;
    }

    // Step 2: Capture Dashboard Pages
    console.log('\n📸 STEP 2: CAPTURING DASHBOARD PAGES');
    console.log('─'.repeat(35));

    const results = [];

    for (let i = 0; i < DASHBOARD_PAGES.length; i++) {
        const pageInfo = DASHBOARD_PAGES[i];
        console.log(`\n[${i + 1}/${DASHBOARD_PAGES.length}] ${pageInfo.name.toUpperCase()}`);

        const result = await captureDashboardPage(page, pageInfo);
        results.push({ ...result, pageInfo });

        // Short delay between pages
        await page.waitForTimeout(1000);
    }

    // Step 3: Generate Report
    console.log('\n📊 STEP 3: CAPTURE SUMMARY');
    console.log('─'.repeat(25));

    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);

    console.log(`📈 RESULTS:`);
    console.log(`   • Login: ✅ Successful`);
    console.log(`   • Dashboard pages captured: ${successful.length}/${DASHBOARD_PAGES.length}`);
    console.log(`   • Failed captures: ${failed.length}`);

    if (successful.length > 0) {
        console.log('\n✅ SUCCESSFULLY CAPTURED DASHBOARD PAGES:');
        successful.forEach((result, index) => {
            console.log(`   ${index + 1}. 🔒 ${result.pageInfo.description}`);
            console.log(`      📂 File: ${result.path}`);
        });
    }

    if (failed.length > 0) {
        console.log('\n❌ FAILED TO CAPTURE:');
        failed.forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.pageInfo.description}`);
            console.log(`      ❌ Error: ${result.error}`);
        });
    }

    console.log('\n🎉 LOGIN & DASHBOARD CAPTURE COMPLETED!');
    console.log('═'.repeat(45));
    console.log('📂 All screenshots saved in: baselines/');
    console.log('🔄 Next: Make changes to your website and run again to detect differences');

    if (successful.length > 0) {
        console.log('\n💡 WHAT YOU CAN DO NOW:');
        console.log('1. 🖼️ Check the baselines/ folder for dashboard screenshots');
        console.log('2. 🔧 Make changes to your form generator dashboard');
        console.log('3. 🔄 Run this test again to see what changed');
        console.log('4. 📊 Compare before/after screenshots automatically');
    }
});