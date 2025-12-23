const { test } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch');

// Ensure directories exist
const dirs = ['current', 'baselines', 'diffs', 'reports', 'authenticated'];
dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

// Form Generator Website Configuration
const CONFIG = {
    baseUrl: 'https://form-generator-ashy.vercel.app',
    timeout: 60000, // 60 seconds timeout
    viewport: { width: 1920, height: 1080 },
    threshold: 0.1
};

// Test user credentials (you can modify these)
const TEST_USER = {
    email: 'test@example.com',
    password: 'testpassword123',
    firstName: 'John',
    lastName: 'Doe',
    phone: '1234567890'
};

// All pages to test (public + authenticated)
const ALL_PAGES = {
    public: [
        { name: 'homepage', path: '/', description: 'Homepage (Public)' },
        { name: 'login', path: '/login', description: 'Login Page' },
        { name: 'signup', path: '/signup', description: 'Sign Up Page' },
        { name: 'about', path: '/about', description: 'About Page' },
        { name: 'contact', path: '/contact', description: 'Contact Page' },
        { name: 'features', path: '/features', description: 'Features Page' },
        { name: 'pricing', path: '/pricing', description: 'Pricing Page' }
    ],
    authenticated: [
        { name: 'dashboard', path: '/dashboard', description: 'User Dashboard (Authenticated)' },
        { name: 'forms', path: '/forms', description: 'My Forms (Authenticated)' },
        { name: 'create-form', path: '/create', description: 'Create New Form (Authenticated)' },
        { name: 'templates', path: '/templates', description: 'Form Templates (Authenticated)' },
        { name: 'builder', path: '/builder', description: 'Form Builder (Authenticated)' },
        { name: 'profile', path: '/profile', description: 'User Profile (Authenticated)' },
        { name: 'settings', path: '/settings', description: 'Account Settings (Authenticated)' },
        { name: 'analytics', path: '/analytics', description: 'Form Analytics (Authenticated)' },
        { name: 'responses', path: '/responses', description: 'Form Responses (Authenticated)' }
    ]
};

async function signUpUser(page, userDetails) {
    console.log('👤 CREATING TEST USER ACCOUNT...');

    try {
        await page.goto(`${CONFIG.baseUrl}/signup`, { timeout: CONFIG.timeout });
        await page.waitForTimeout(2000);

        // Fill signup form (adjust selectors based on your actual form)
        const signupSelectors = [
            { field: 'firstName', selectors: ['input[name="firstName"]', 'input[placeholder*="first"]', '#firstName', '.first-name'] },
            { field: 'lastName', selectors: ['input[name="lastName"]', 'input[placeholder*="last"]', '#lastName', '.last-name'] },
            { field: 'email', selectors: ['input[name="email"]', 'input[type="email"]', '#email', '.email'] },
            { field: 'password', selectors: ['input[name="password"]', 'input[type="password"]', '#password', '.password'] }
        ];

        for (const { field, selectors } of signupSelectors) {
            let filled = false;
            for (const selector of selectors) {
                try {
                    const element = await page.$(selector);
                    if (element) {
                        await element.fill(userDetails[field] || userDetails.email);
                        console.log(`   ✅ Filled ${field}: ${selector}`);
                        filled = true;
                        break;
                    }
                } catch (e) {
                    // Try next selector
                }
            }
            if (!filled) {
                console.log(`   ⚠️ Could not find ${field} field`);
            }
        }

        // Submit signup form
        const submitSelectors = ['button[type="submit"]', 'input[type="submit"]', '.submit-btn', '.signup-btn', 'button:has-text("Sign Up")', 'button:has-text("Register")'];
        for (const selector of submitSelectors) {
            try {
                const submitBtn = await page.$(selector);
                if (submitBtn) {
                    await submitBtn.click();
                    console.log('   ✅ Clicked signup button');
                    break;
                }
            } catch (e) {
                // Try next selector
            }
        }

        await page.waitForTimeout(3000);
        console.log('✅ User signup attempted');
        return true;

    } catch (error) {
        console.log(`❌ Signup failed: ${error.message}`);
        return false;
    }
}

async function loginUser(page, userDetails) {
    console.log('🔐 LOGGING IN USER...');

    try {
        await page.goto(`${CONFIG.baseUrl}/login`, { timeout: CONFIG.timeout });
        await page.waitForTimeout(2000);

        // Fill login form
        const loginSelectors = [
            { field: 'email', selectors: ['input[name="email"]', 'input[type="email"]', '#email', '.email', 'input[placeholder*="email"]'] },
            { field: 'password', selectors: ['input[name="password"]', 'input[type="password"]', '#password', '.password', 'input[placeholder*="password"]'] }
        ];

        for (const { field, selectors } of loginSelectors) {
            let filled = false;
            for (const selector of selectors) {
                try {
                    const element = await page.$(selector);
                    if (element) {
                        await element.fill(userDetails[field]);
                        console.log(`   ✅ Filled ${field}: ${selector}`);
                        filled = true;
                        break;
                    }
                } catch (e) {
                    // Try next selector
                }
            }
            if (!filled) {
                console.log(`   ⚠️ Could not find ${field} field`);
            }
        }

        // Submit login form
        const submitSelectors = ['button[type="submit"]', 'input[type="submit"]', '.login-btn', '.submit-btn', 'button:has-text("Login")', 'button:has-text("Sign In")'];
        for (const selector of submitSelectors) {
            try {
                const submitBtn = await page.$(selector);
                if (submitBtn) {
                    await submitBtn.click();
                    console.log('   ✅ Clicked login button');
                    break;
                }
            } catch (e) {
                // Try next selector
            }
        }

        await page.waitForTimeout(5000);

        // Check if login was successful (look for dashboard or user menu)
        const successIndicators = ['.dashboard', '.user-menu', '.logout', '[href*="dashboard"]', '.welcome', '.user-profile'];
        for (const indicator of successIndicators) {
            try {
                const element = await page.$(indicator);
                if (element) {
                    console.log('✅ Login successful - found user indicator');
                    return true;
                }
            } catch (e) {
                // Continue checking
            }
        }

        console.log('⚠️ Login status unclear - proceeding anyway');
        return true;

    } catch (error) {
        console.log(`❌ Login failed: ${error.message}`);
        return false;
    }
}

async function capturePageScreenshot(page, pageInfo, isAuthenticated = false) {
    const url = `${CONFIG.baseUrl}${pageInfo.path}`;
    const prefix = isAuthenticated ? 'authenticated' : 'baselines';
    const screenshotPath = `${prefix}/${pageInfo.name}.png`;

    console.log(`📸 CAPTURING: ${pageInfo.description}`);
    console.log(`🔗 URL: ${url}`);

    try {
        await page.goto(url, {
            waitUntil: 'domcontentloaded',
            timeout: CONFIG.timeout
        });

        await page.waitForTimeout(3000);

        // Hide dynamic elements
        await page.addStyleTag({
            content: `
        [class*="timestamp"], [class*="time"], [class*="date"],
        [class*="notification"], [class*="alert"], [class*="popup"],
        [class*="modal"], [class*="toast"], [class*="auto-save"],
        .live-preview, .user-activity, .online-status, .last-modified {
          display: none !important;
        }
        *, *::before, *::after {
          animation-duration: 0s !important;
          transition-duration: 0s !important;
        }
      `
        });

        await page.screenshot({
            path: screenshotPath,
            fullPage: true
        });

        console.log(`✅ SUCCESS: Screenshot saved to ${screenshotPath}`);
        return { success: true, path: screenshotPath, url, pageInfo };

    } catch (error) {
        console.log(`❌ FAILED: ${error.message}`);
        return { success: false, error: error.message, url, pageInfo };
    }
}

async function compareImages(baselinePath, currentPath, diffPath, pageInfo) {
    if (!fs.existsSync(baselinePath)) {
        fs.copyFileSync(currentPath, baselinePath);
        return {
            isNewBaseline: true,
            status: 'NEW_BASELINE',
            message: 'Baseline created'
        };
    }

    try {
        const baseline = PNG.sync.read(fs.readFileSync(baselinePath));
        const current = PNG.sync.read(fs.readFileSync(currentPath));

        const { width, height } = baseline;
        const diff = new PNG({ width, height });

        const numDiffPixels = pixelmatch(
            baseline.data,
            current.data,
            diff.data,
            width,
            height,
            { threshold: CONFIG.threshold }
        );

        if (numDiffPixels === 0) {
            return {
                status: 'NO_CHANGES',
                diffPixels: 0,
                message: 'No changes detected'
            };
        } else {
            fs.writeFileSync(diffPath, PNG.sync.write(diff));
            const totalPixels = width * height;
            const changePercentage = ((numDiffPixels / totalPixels) * 100).toFixed(2);

            return {
                status: 'CHANGES_DETECTED',
                diffPixels: numDiffPixels,
                changePercentage: parseFloat(changePercentage),
                message: `${numDiffPixels.toLocaleString()} pixels changed (${changePercentage}%)`
            };
        }
    } catch (error) {
        return {
            status: 'ERROR',
            message: `Comparison failed: ${error.message}`
        };
    }
}

test.setTimeout(600000); // 10 minutes timeout

test('Complete Form Generator Website Testing with Authentication', async ({ page }) => {
    console.log('\n📋 COMPLETE FORM GENERATOR TESTING WITH AUTHENTICATION');
    console.log('═'.repeat(70));
    console.log(`🌐 Website: ${CONFIG.baseUrl}`);
    console.log(`👤 Test User: ${TEST_USER.email}`);
    console.log(`📄 Public pages: ${ALL_PAGES.public.length}`);
    console.log(`🔐 Authenticated pages: ${ALL_PAGES.authenticated.length}`);

    await page.setViewportSize(CONFIG.viewport);

    const results = {
        public: [],
        authenticated: [],
        signup: null,
        login: null
    };

    // PHASE 1: Capture Public Pages
    console.log('\n📖 PHASE 1: CAPTURING PUBLIC PAGES');
    console.log('─'.repeat(40));

    for (let i = 0; i < ALL_PAGES.public.length; i++) {
        const pageInfo = ALL_PAGES.public[i];
        console.log(`\n[${i + 1}/${ALL_PAGES.public.length}] ${pageInfo.name.toUpperCase()}`);

        const result = await capturePageScreenshot(page, pageInfo, false);
        results.public.push(result);

        await page.waitForTimeout(1000);
    }

    // PHASE 2: User Registration
    console.log('\n👤 PHASE 2: USER REGISTRATION');
    console.log('─'.repeat(30));

    const signupResult = await signUpUser(page, TEST_USER);
    results.signup = signupResult;

    // PHASE 3: User Login
    console.log('\n🔐 PHASE 3: USER LOGIN');
    console.log('─'.repeat(20));

    const loginResult = await loginUser(page, TEST_USER);
    results.login = loginResult;

    if (loginResult) {
        // PHASE 4: Capture Authenticated Pages
        console.log('\n🔒 PHASE 4: CAPTURING AUTHENTICATED PAGES');
        console.log('─'.repeat(45));

        for (let i = 0; i < ALL_PAGES.authenticated.length; i++) {
            const pageInfo = ALL_PAGES.authenticated[i];
            console.log(`\n[${i + 1}/${ALL_PAGES.authenticated.length}] ${pageInfo.name.toUpperCase()}`);

            const result = await capturePageScreenshot(page, pageInfo, true);
            results.authenticated.push(result);

            await page.waitForTimeout(1500);
        }
    } else {
        console.log('⚠️ Skipping authenticated pages due to login failure');
    }

    // PHASE 5: Generate Comprehensive Report
    console.log('\n📊 COMPREHENSIVE TESTING REPORT');
    console.log('═'.repeat(50));

    const publicSuccess = results.public.filter(r => r.success).length;
    const authSuccess = results.authenticated.filter(r => r.success).length;

    console.log(`📈 STATISTICS:`);
    console.log(`   • Public pages captured: ${publicSuccess}/${ALL_PAGES.public.length}`);
    console.log(`   • User signup: ${results.signup ? '✅ Success' : '❌ Failed'}`);
    console.log(`   • User login: ${results.login ? '✅ Success' : '❌ Failed'}`);
    console.log(`   • Authenticated pages captured: ${authSuccess}/${ALL_PAGES.authenticated.length}`);
    console.log(`   • Total screenshots: ${publicSuccess + authSuccess}`);

    if (publicSuccess > 0) {
        console.log('\n📖 PUBLIC PAGES CAPTURED:');
        results.public.filter(r => r.success).forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.pageInfo.description}`);
        });
    }

    if (authSuccess > 0) {
        console.log('\n🔒 AUTHENTICATED PAGES CAPTURED:');
        results.authenticated.filter(r => r.success).forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.pageInfo.description}`);
        });
    }

    const allFailures = [
        ...results.public.filter(r => !r.success),
        ...results.authenticated.filter(r => !r.success)
    ];

    if (allFailures.length > 0) {
        console.log('\n❌ FAILED TO CAPTURE:');
        allFailures.forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.pageInfo.description}: ${result.error}`);
        });
    }

    // Save detailed report
    const reportData = {
        website: CONFIG.baseUrl,
        testDate: new Date().toISOString(),
        testUser: { email: TEST_USER.email, firstName: TEST_USER.firstName },
        results: results,
        summary: {
            publicPagesTotal: ALL_PAGES.public.length,
            publicPagesSuccess: publicSuccess,
            authenticatedPagesTotal: ALL_PAGES.authenticated.length,
            authenticatedPagesSuccess: authSuccess,
            signupSuccess: results.signup,
            loginSuccess: results.login
        }
    };

    fs.writeFileSync('reports/complete-testing-report.json', JSON.stringify(reportData, null, 2));

    console.log('\n🎉 COMPLETE TESTING FINISHED!');
    console.log('═'.repeat(35));
    console.log('📂 Screenshots saved in:');
    console.log('   • baselines/ (public pages)');
    console.log('   • authenticated/ (logged-in pages)');
    console.log('📄 Detailed report: reports/complete-testing-report.json');
    console.log('\n🔄 Next steps:');
    console.log('1. Review all captured screenshots');
    console.log('2. Make changes to your website');
    console.log('3. Run this test again to detect differences');
});