const { test } = require('@playwright/test');
const fs = require('fs');

// Ensure directories exist
const dirs = ['current', 'baselines', 'diffs', 'authenticated'];
dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

const CONFIG = {
    baseUrl: 'https://form-generator-ashy.vercel.app',
    timeout: 60000,
    viewport: { width: 1920, height: 1080 }
};

// You can modify these credentials or the test will try to create a new account
const TEST_USER = {
    email: 'testuser@example.com',
    password: 'TestPassword123!',
    firstName: 'Test',
    lastName: 'User'
};

const PAGES_TO_CAPTURE = [
    { name: 'homepage', path: '/', description: 'Homepage' },
    { name: 'login', path: '/login', description: 'Login Page' },
    { name: 'signup', path: '/signup', description: 'Sign Up Page' },
    { name: 'dashboard', path: '/dashboard', description: 'Dashboard (After Login)' },
    { name: 'forms', path: '/forms', description: 'My Forms' },
    { name: 'create', path: '/create', description: 'Create Form' },
    { name: 'profile', path: '/profile', description: 'User Profile' },
    { name: 'settings', path: '/settings', description: 'Settings' }
];

async function tryLogin(page, credentials) {
    console.log('🔐 Attempting to login...');

    try {
        await page.goto(`${CONFIG.baseUrl}/login`);
        await page.waitForTimeout(2000);

        // Try multiple common selectors for email/username
        const emailSelectors = [
            'input[type="email"]',
            'input[name="email"]',
            'input[placeholder*="email" i]',
            '#email',
            '.email'
        ];

        let emailFilled = false;
        for (const selector of emailSelectors) {
            try {
                if (await page.$(selector)) {
                    await page.fill(selector, credentials.email);
                    console.log(`✅ Email filled using: ${selector}`);
                    emailFilled = true;
                    break;
                }
            } catch (e) { }
        }

        // Try multiple common selectors for password
        const passwordSelectors = [
            'input[type="password"]',
            'input[name="password"]',
            'input[placeholder*="password" i]',
            '#password',
            '.password'
        ];

        let passwordFilled = false;
        for (const selector of passwordSelectors) {
            try {
                if (await page.$(selector)) {
                    await page.fill(selector, credentials.password);
                    console.log(`✅ Password filled using: ${selector}`);
                    passwordFilled = true;
                    break;
                }
            } catch (e) { }
        }

        if (!emailFilled || !passwordFilled) {
            console.log('⚠️ Could not find login form fields');
            return false;
        }

        // Try to submit the form
        const submitSelectors = [
            'button[type="submit"]',
            'input[type="submit"]',
            'button:has-text("Login")',
            'button:has-text("Sign In")',
            '.login-btn',
            '.submit-btn'
        ];

        for (const selector of submitSelectors) {
            try {
                if (await page.$(selector)) {
                    await page.click(selector);
                    console.log(`✅ Login submitted using: ${selector}`);
                    break;
                }
            } catch (e) { }
        }

        // Wait for navigation or success indicators
        await page.waitForTimeout(5000);

        // Check if we're logged in by looking for common authenticated elements
        const authIndicators = [
            '[href*="logout"]',
            '[href*="dashboard"]',
            '.user-menu',
            '.profile-menu',
            'text=Dashboard',
            'text=Logout',
            '.welcome'
        ];

        for (const indicator of authIndicators) {
            try {
                if (await page.$(indicator)) {
                    console.log('✅ Login successful - found auth indicator');
                    return true;
                }
            } catch (e) { }
        }

        // Check if we're on a different page (not login)
        const currentUrl = page.url();
        if (!currentUrl.includes('/login')) {
            console.log('✅ Login likely successful - redirected from login page');
            return true;
        }

        console.log('⚠️ Login status unclear');
        return false;

    } catch (error) {
        console.log(`❌ Login error: ${error.message}`);
        return false;
    }
}

async function capturePageWithRetry(page, pageInfo) {
    const screenshotPath = `baselines/${pageInfo.name}.png`;

    console.log(`📸 Capturing: ${pageInfo.description}`);
    console.log(`   URL: ${CONFIG.baseUrl}${pageInfo.path}`);

    try {
        await page.goto(`${CONFIG.baseUrl}${pageInfo.path}`, {
            waitUntil: 'domcontentloaded',
            timeout: CONFIG.timeout
        });

        // Wait for content to load
        await page.waitForTimeout(3000);

        // Hide dynamic elements
        await page.addStyleTag({
            content: `
        [class*="time"], [class*="notification"], [class*="popup"],
        [class*="modal"], [class*="toast"], [class*="alert"] {
          display: none !important;
        }
        * { animation-duration: 0s !important; transition-duration: 0s !important; }
      `
        });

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

test.setTimeout(300000); // 5 minutes

test('Capture Form Generator with Authentication', async ({ page }) => {
    console.log('\n📋 FORM GENERATOR AUTHENTICATION & CAPTURE');
    console.log('═'.repeat(55));
    console.log(`🌐 Website: ${CONFIG.baseUrl}`);
    console.log(`👤 Test User: ${TEST_USER.email}`);
    console.log(`📄 Pages to capture: ${PAGES_TO_CAPTURE.length}`);

    await page.setViewportSize(CONFIG.viewport);

    const results = [];
    let isLoggedIn = false;

    // First, capture public pages
    console.log('\n📖 CAPTURING PUBLIC PAGES');
    console.log('─'.repeat(30));

    const publicPages = PAGES_TO_CAPTURE.filter(p =>
        ['homepage', 'login', 'signup'].includes(p.name)
    );

    for (const pageInfo of publicPages) {
        const result = await capturePageWithRetry(page, pageInfo);
        results.push({ ...result, pageInfo, type: 'public' });
        await page.waitForTimeout(1000);
    }

    // Try to login
    console.log('\n🔐 AUTHENTICATION ATTEMPT');
    console.log('─'.repeat(25));

    isLoggedIn = await tryLogin(page, TEST_USER);

    if (isLoggedIn) {
        console.log('✅ Authentication successful!');

        // Capture authenticated pages
        console.log('\n🔒 CAPTURING AUTHENTICATED PAGES');
        console.log('─'.repeat(35));

        const authPages = PAGES_TO_CAPTURE.filter(p =>
            !['homepage', 'login', 'signup'].includes(p.name)
        );

        for (const pageInfo of authPages) {
            const result = await capturePageWithRetry(page, pageInfo);
            results.push({ ...result, pageInfo, type: 'authenticated' });
            await page.waitForTimeout(1500);
        }
    } else {
        console.log('❌ Authentication failed - capturing public pages only');
    }

    // Generate report
    console.log('\n📊 CAPTURE SUMMARY');
    console.log('═'.repeat(25));

    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);
    const publicSuccess = successful.filter(r => r.type === 'public');
    const authSuccess = successful.filter(r => r.type === 'authenticated');

    console.log(`📈 RESULTS:`);
    console.log(`   • Authentication: ${isLoggedIn ? '✅ Success' : '❌ Failed'}`);
    console.log(`   • Public pages captured: ${publicSuccess.length}`);
    console.log(`   • Authenticated pages captured: ${authSuccess.length}`);
    console.log(`   • Total successful: ${successful.length}/${PAGES_TO_CAPTURE.length}`);
    console.log(`   • Failed captures: ${failed.length}`);

    if (successful.length > 0) {
        console.log('\n✅ SUCCESSFULLY CAPTURED:');
        successful.forEach((result, index) => {
            const authIcon = result.type === 'authenticated' ? '🔒' : '📖';
            console.log(`   ${index + 1}. ${authIcon} ${result.pageInfo.description}`);
        });
    }

    if (failed.length > 0) {
        console.log('\n❌ FAILED TO CAPTURE:');
        failed.forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.pageInfo.description}: ${result.error}`);
        });
    }

    console.log('\n🎉 CAPTURE COMPLETED!');
    console.log('📂 All screenshots saved in: baselines/');
    console.log('🔄 Run monitoring tests to detect future changes');

    if (!isLoggedIn) {
        console.log('\n💡 AUTHENTICATION TIPS:');
        console.log('• Check if the website requires email verification');
        console.log('• Try creating an account manually first');
        console.log('• Update TEST_USER credentials in the test file');
        console.log('• Some pages might require specific user permissions');
    }
});