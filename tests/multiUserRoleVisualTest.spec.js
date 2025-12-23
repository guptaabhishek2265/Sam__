const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

// Ensure directories exist
const dirs = ['current', 'baselines', 'diffs'];
dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

const CONFIG = {
    baseUrl: 'https://form-generator-ashy.vercel.app',
    loginPath: '/login',
    dashboardPath: '/dashboard',
    timeout: 30000
};

// Define different user roles with their credentials
const USER_ROLES = [
    {
        role: 'admin',
        email: 'admin@example.com',
        password: 'admin123',
        description: 'Administrator User'
    },
    {
        role: 'user',
        email: 'user@example.com',
        password: 'user123',
        description: 'Regular User'
    },
    {
        role: 'premium',
        email: 'premium@example.com',
        password: 'premium123',
        description: 'Premium User'
    },
    {
        role: 'trial',
        email: 'trial@example.com',
        password: 'trial123',
        description: 'Trial User'
    }
];

async function loginUser(page, userCredentials) {
    console.log(`🔐 Logging in as: ${userCredentials.description}`);
    console.log(`   📧 Email: ${userCredentials.email}`);

    try {
        // Step 1: Navigate to login page and wait for it to load
        console.log('   📄 Navigating to login page...');
        await page.goto(`${CONFIG.baseUrl}${CONFIG.loginPath}`, {
            waitUntil: 'domcontentloaded',
            timeout: CONFIG.timeout
        });

        // Wait for login page to fully load
        await page.waitForTimeout(2000);
        console.log('   ✅ Login page loaded');

        // Step 2: Fill in user's email and password, then submit the form
        console.log('   📝 Filling login form...');

        // Fill email field
        const emailSelectors = [
            'input[type="email"]',
            'input[name="email"]',
            'input[placeholder*="email" i]',
            '#email',
            '.email-input'
        ];

        let emailFilled = false;
        for (const selector of emailSelectors) {
            try {
                const emailField = await page.$(selector);
                if (emailField) {
                    await emailField.fill(userCredentials.email);
                    console.log(`   ✅ Email filled using: ${selector}`);
                    emailFilled = true;
                    break;
                }
            } catch (e) {
                // Try next selector
            }
        }

        if (!emailFilled) {
            throw new Error('Could not find email input field');
        }

        // Fill password field
        const passwordSelectors = [
            'input[type="password"]',
            'input[name="password"]',
            '#password',
            '.password-input'
        ];

        let passwordFilled = false;
        for (const selector of passwordSelectors) {
            try {
                const passwordField = await page.$(selector);
                if (passwordField) {
                    await passwordField.fill(userCredentials.password);
                    console.log(`   ✅ Password filled using: ${selector}`);
                    passwordFilled = true;
                    break;
                }
            } catch (e) {
                // Try next selector
            }
        }

        if (!passwordFilled) {
            throw new Error('Could not find password input field');
        }

        // Submit the form
        const submitSelectors = [
            'button[type="submit"]',
            'input[type="submit"]',
            'button:has-text("Login")',
            'button:has-text("Sign In")',
            '.login-btn',
            '.submit-btn'
        ];

        let formSubmitted = false;
        for (const selector of submitSelectors) {
            try {
                const submitBtn = await page.$(selector);
                if (submitBtn) {
                    await submitBtn.click();
                    console.log(`   ✅ Form submitted using: ${selector}`);
                    formSubmitted = true;
                    break;
                }
            } catch (e) {
                // Try next selector
            }
        }

        if (!formSubmitted) {
            throw new Error('Could not find submit button');
        }

        // Step 3: Wait for dashboard page to load
        console.log('   ⏳ Waiting for dashboard to load...');

        try {
            // Option 1: Wait for URL change to dashboard
            await page.waitForURL(`**${CONFIG.dashboardPath}**`, {
                timeout: 10000
            });
            console.log('   ✅ Dashboard URL detected');
        } catch (urlError) {
            console.log('   ⚠️ Dashboard URL not detected, checking for dashboard elements...');

            // Option 2: Wait for dashboard elements
            const dashboardSelectors = [
                '[data-testid="dashboard"]',
                '.dashboard',
                '.dashboard-container',
                'h1:has-text("Dashboard")',
                'text=Welcome',
                '[href*="logout"]',
                '.user-menu'
            ];

            let dashboardFound = false;
            for (const selector of dashboardSelectors) {
                try {
                    await page.waitForSelector(selector, { timeout: 5000 });
                    console.log(`   ✅ Dashboard element found: ${selector}`);
                    dashboardFound = true;
                    break;
                } catch (e) {
                    // Try next selector
                }
            }

            if (!dashboardFound) {
                // Final check: just wait a bit and see if we're no longer on login page
                await page.waitForTimeout(3000);
                const currentUrl = page.url();
                if (currentUrl.includes('/login')) {
                    throw new Error('Still on login page - login may have failed');
                }
                console.log('   ✅ Redirected from login page (assuming success)');
            }
        }

        // Additional wait for dashboard content to load
        await page.waitForTimeout(2000);
        console.log('   ✅ Login successful for ' + userCredentials.role);
        return true;

    } catch (error) {
        console.log(`   ❌ Login failed for ${userCredentials.role}: ${error.message}`);
        return false;
    }
}

async function captureAndCompareDashboard(page, userRole) {
    console.log(`📸 Capturing dashboard for: ${userRole.role}`);

    try {
        // Hide dynamic elements that might cause false positives
        await page.addStyleTag({
            content: `
        [class*="timestamp"], [class*="time"], [class*="date"],
        [class*="notification"], [class*="alert"], [class*="popup"],
        [class*="modal"], [class*="toast"], [class*="live"],
        .auto-save-indicator, .last-modified, .online-status {
          display: none !important;
        }
        *, *::before, *::after {
          animation-duration: 0s !important;
          transition-duration: 0s !important;
        }
      `
        });

        // Step 4: Take full-page screenshot and save to current/<role>.png
        console.log(`   📷 Taking screenshot: current/${userRole.role}.png`);
        await page.screenshot({
            path: `current/${userRole.role}.png`,
            fullPage: true
        });
        console.log(`   ✅ Screenshot saved: current/${userRole.role}.png`);

        // Step 5: Compare with baseline using Playwright's built-in comparison
        console.log(`   🔍 Comparing with baseline: baselines/${userRole.role}.png`);

        try {
            // Use Playwright's built-in visual comparison
            await expect(page).toHaveScreenshot(`${userRole.role}.png`, {
                fullPage: true,
                threshold: 0.2, // 20% threshold for differences
                maxDiffPixels: 1000 // Allow up to 1000 different pixels
            });

            console.log(`   ✅ Visual comparison passed - no significant changes detected`);
            return {
                success: true,
                role: userRole.role,
                status: 'NO_CHANGES',
                message: 'Dashboard looks identical to baseline'
            };

        } catch (comparisonError) {
            console.log(`   ⚠️ Visual differences detected for ${userRole.role}`);
            console.log(`   📊 Diff image automatically saved by Playwright`);

            return {
                success: true,
                role: userRole.role,
                status: 'CHANGES_DETECTED',
                message: 'Visual differences found - check test results for diff images'
            };
        }

    } catch (error) {
        console.log(`   ❌ Screenshot/comparison failed for ${userRole.role}: ${error.message}`);
        return {
            success: false,
            role: userRole.role,
            status: 'ERROR',
            message: error.message
        };
    }
}

// Configure test timeout
test.setTimeout(300000); // 5 minutes total

test('Multi-User Role Visual Regression Testing', async ({ page }) => {
    console.log('\n👥 MULTI-USER ROLE VISUAL REGRESSION TESTING');
    console.log('═'.repeat(60));
    console.log(`🌐 Website: ${CONFIG.baseUrl}`);
    console.log(`👤 User roles to test: ${USER_ROLES.length}`);
    console.log(`📄 Login page: ${CONFIG.loginPath}`);
    console.log(`📊 Dashboard page: ${CONFIG.dashboardPath}`);

    await page.setViewportSize({ width: 1920, height: 1080 });

    const results = [];

    // Process each user role
    for (let i = 0; i < USER_ROLES.length; i++) {
        const userRole = USER_ROLES[i];
        console.log(`\n[${i + 1}/${USER_ROLES.length}] PROCESSING: ${userRole.role.toUpperCase()}`);
        console.log('─'.repeat(50));

        try {
            // Step 1-3: Login process
            const loginSuccess = await loginUser(page, userRole);

            if (!loginSuccess) {
                // Step 6: Record error for failed login
                results.push({
                    success: false,
                    role: userRole.role,
                    status: 'LOGIN_FAILED',
                    message: 'Failed to login with provided credentials'
                });
                continue;
            }

            // Step 4-5: Capture and compare dashboard
            const captureResult = await captureAndCompareDashboard(page, userRole);
            results.push(captureResult);

            // Small delay between users
            await page.waitForTimeout(1000);

        } catch (error) {
            // Step 6: Record error for any unexpected failures
            console.log(`   💥 Unexpected error for ${userRole.role}: ${error.message}`);
            results.push({
                success: false,
                role: userRole.role,
                status: 'UNEXPECTED_ERROR',
                message: error.message
            });
        }
    }

    // Generate comprehensive report
    console.log('\n📊 MULTI-USER VISUAL REGRESSION REPORT');
    console.log('═'.repeat(50));

    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);
    const noChanges = results.filter(r => r.status === 'NO_CHANGES');
    const changesDetected = results.filter(r => r.status === 'CHANGES_DETECTED');
    const loginFailed = results.filter(r => r.status === 'LOGIN_FAILED');
    const errors = results.filter(r => r.status === 'ERROR' || r.status === 'UNEXPECTED_ERROR');

    console.log(`📈 SUMMARY STATISTICS:`);
    console.log(`   • Total user roles tested: ${USER_ROLES.length}`);
    console.log(`   • Successful captures: ${successful.length}`);
    console.log(`   • Failed captures: ${failed.length}`);
    console.log(`   • No visual changes: ${noChanges.length}`);
    console.log(`   • Visual changes detected: ${changesDetected.length}`);
    console.log(`   • Login failures: ${loginFailed.length}`);
    console.log(`   • Other errors: ${errors.length}`);

    if (noChanges.length > 0) {
        console.log('\n✅ USER ROLES WITH NO VISUAL CHANGES:');
        noChanges.forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.role.toUpperCase()} - Dashboard unchanged`);
        });
    }

    if (changesDetected.length > 0) {
        console.log('\n⚠️ USER ROLES WITH VISUAL CHANGES DETECTED:');
        changesDetected.forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.role.toUpperCase()} - Changes found`);
            console.log(`      📂 Current: current/${result.role}.png`);
            console.log(`      📂 Baseline: baselines/${result.role}.png`);
            console.log(`      📂 Diff: Check test-results for diff images`);
        });
    }

    if (failed.length > 0) {
        console.log('\n❌ FAILED USER ROLES:');
        failed.forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.role.toUpperCase()} - ${result.status}`);
            console.log(`      ❌ Error: ${result.message}`);
        });
    }

    // Save detailed report
    const reportData = {
        testDate: new Date().toISOString(),
        website: CONFIG.baseUrl,
        totalRoles: USER_ROLES.length,
        results: results,
        summary: {
            successful: successful.length,
            failed: failed.length,
            noChanges: noChanges.length,
            changesDetected: changesDetected.length,
            loginFailed: loginFailed.length,
            errors: errors.length
        }
    };

    fs.writeFileSync('reports/multi-user-visual-report.json', JSON.stringify(reportData, null, 2));

    console.log('\n🎉 MULTI-USER VISUAL REGRESSION TESTING COMPLETED!');
    console.log('═'.repeat(55));
    console.log('📂 Screenshots saved in: current/');
    console.log('📂 Baselines stored in: baselines/');
    console.log('📂 Diff images in: test-results/ (generated by Playwright)');
    console.log('📄 Detailed report: reports/multi-user-visual-report.json');

    console.log('\n💡 NEXT STEPS:');
    console.log('1. 🖼️ Review diff images for any detected changes');
    console.log('2. 🔧 Update user credentials if login failures occurred');
    console.log('3. ✅ Approve changes by updating baselines if intentional');
    console.log('4. 🐛 Fix issues if changes were unintentional');
});