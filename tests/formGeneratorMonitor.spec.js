const { test } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch');

// Ensure directories exist
const dirs = ['current', 'baselines', 'diffs', 'reports'];
dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

// Form Generator Website Configuration
const FORM_GENERATOR_CONFIG = {
    baseUrl: 'https://form-generator-ashy.vercel.app',
    timeout: 45000, // 45 seconds timeout
    viewport: { width: 1920, height: 1080 },
    threshold: 0.1 // 10% threshold for form generator (more sensitive)
};

// Form Generator specific pages
const FORM_PAGES = [
    { name: 'homepage', path: '/', description: 'Form Generator Homepage' },
    { name: 'create-form', path: '/create', description: 'Create New Form' },
    { name: 'templates', path: '/templates', description: 'Form Templates' },
    { name: 'dashboard', path: '/dashboard', description: 'User Dashboard' },
    { name: 'forms', path: '/forms', description: 'My Forms' },
    { name: 'builder', path: '/builder', description: 'Form Builder' },
    { name: 'preview', path: '/preview', description: 'Form Preview' },
    { name: 'settings', path: '/settings', description: 'Settings Page' },
    { name: 'profile', path: '/profile', description: 'User Profile' },
    { name: 'help', path: '/help', description: 'Help & Documentation' },
    { name: 'about', path: '/about', description: 'About Page' },
    { name: 'contact', path: '/contact', description: 'Contact Page' },
    { name: 'pricing', path: '/pricing', description: 'Pricing Plans' },
    { name: 'features', path: '/features', description: 'Features Page' },
    { name: 'login', path: '/login', description: 'Login Page' },
    { name: 'signup', path: '/signup', description: 'Sign Up Page' },
    { name: 'forgot-password', path: '/forgot-password', description: 'Forgot Password' }
];

async function captureFormGeneratorPage(page, pageInfo, config) {
    const url = `${config.baseUrl}${pageInfo.path}`;
    const screenshotPath = `baselines/${pageInfo.name}.png`;

    console.log(`📋 CAPTURING: ${pageInfo.description}`);
    console.log(`🔗 URL: ${url}`);

    try {
        // Navigate to page
        await page.goto(url, {
            waitUntil: 'domcontentloaded',
            timeout: config.timeout
        });

        // Wait for form generator content to load
        await page.waitForTimeout(2000);

        // Hide dynamic elements specific to form generators
        await page.addStyleTag({
            content: `
        /* Hide dynamic form generator elements */
        [class*="timestamp"], [class*="time"], [class*="date"],
        [class*="notification"], [class*="alert"], [class*="popup"],
        [class*="modal"], [class*="toast"], [class*="banner"],
        [class*="live"], [class*="real-time"], [class*="auto-save"],
        .form-counter, .live-preview, .auto-save-indicator,
        .user-activity, .online-status, .last-modified,
        .form-analytics, .visitor-count, .live-responses {
          display: none !important;
        }
        
        /* Disable animations for consistent screenshots */
        *, *::before, *::after {
          animation-duration: 0s !important;
          animation-delay: 0s !important;
          transition-duration: 0s !important;
          transition-delay: 0s !important;
        }
        
        /* Stabilize form builder drag-and-drop elements */
        .draggable, .sortable, .droppable {
          animation: none !important;
          transition: none !important;
        }
      `
        });

        // Take screenshot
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

async function compareFormGeneratorImages(baselinePath, currentPath, diffPath, pageInfo, config) {
    if (!fs.existsSync(baselinePath)) {
        fs.copyFileSync(currentPath, baselinePath);
        console.log(`📋 NEW BASELINE created for: ${pageInfo.description}`);
        return {
            isNewBaseline: true,
            diffPixels: 0,
            status: 'NEW_BASELINE',
            message: 'Baseline created - first time monitoring this form page'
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
            { threshold: config.threshold }
        );

        const totalPixels = width * height;
        const changePercentage = ((numDiffPixels / totalPixels) * 100).toFixed(2);

        if (numDiffPixels === 0) {
            return {
                isNewBaseline: false,
                diffPixels: 0,
                changePercentage: 0,
                status: 'NO_CHANGES',
                message: 'Form page looks identical to baseline'
            };
        } else {
            fs.writeFileSync(diffPath, PNG.sync.write(diff));

            // Determine severity for form generator changes
            let severity = 'LOW';
            let impact = 'Minor visual changes';

            if (changePercentage > 5) {
                severity = 'HIGH';
                impact = 'Major form layout or functionality changes';
            } else if (changePercentage > 1) {
                severity = 'MEDIUM';
                impact = 'Moderate changes - could affect form usability';
            }

            return {
                isNewBaseline: false,
                diffPixels: numDiffPixels,
                changePercentage: parseFloat(changePercentage),
                totalPixels,
                status: 'CHANGES_DETECTED',
                severity,
                impact,
                message: `${numDiffPixels.toLocaleString()} pixels changed (${changePercentage}% of page)`
            };
        }
    } catch (error) {
        return {
            isNewBaseline: false,
            diffPixels: 0,
            status: 'ERROR',
            message: `Comparison failed: ${error.message}`
        };
    }
}

// Set timeout for the entire test
test.setTimeout(300000); // 5 minutes

test('Monitor Form Generator Website for Visual Changes', async ({ page }) => {
    console.log('\n📋 FORM GENERATOR WEBSITE MONITORING');
    console.log('═'.repeat(60));
    console.log(`🌐 Website: ${FORM_GENERATOR_CONFIG.baseUrl}`);
    console.log(`📄 Pages to monitor: ${FORM_PAGES.length}`);
    console.log(`🎯 Sensitivity: ${FORM_GENERATOR_CONFIG.threshold * 100}% threshold`);
    console.log(`⏱️ Timeout: ${FORM_GENERATOR_CONFIG.timeout / 1000} seconds per page`);

    // Set viewport
    await page.setViewportSize(FORM_GENERATOR_CONFIG.viewport);

    const results = [];
    let successCount = 0;
    let failureCount = 0;

    // Monitor each form generator page
    for (let i = 0; i < FORM_PAGES.length; i++) {
        const pageInfo = FORM_PAGES[i];
        console.log(`\n[${i + 1}/${FORM_PAGES.length}] Processing: ${pageInfo.name.toUpperCase()}`);

        // Capture screenshot
        const captureResult = await captureFormGeneratorPage(page, pageInfo, FORM_GENERATOR_CONFIG);

        if (captureResult.success) {
            // Compare with baseline
            const currentPath = `current/${pageInfo.name}.png`;
            const baselinePath = `baselines/${pageInfo.name}.png`;
            const diffPath = `diffs/${pageInfo.name}-diff.png`;

            // Copy to current folder for comparison
            fs.copyFileSync(captureResult.path, currentPath);

            const comparisonResult = await compareFormGeneratorImages(
                baselinePath,
                currentPath,
                diffPath,
                pageInfo,
                FORM_GENERATOR_CONFIG
            );

            results.push({
                pageInfo,
                url: captureResult.url,
                ...comparisonResult
            });

            successCount++;

            // Print immediate result
            const statusEmoji = {
                'NEW_BASELINE': '🆕',
                'NO_CHANGES': '✅',
                'CHANGES_DETECTED': '❌',
                'ERROR': '💥'
            };

            console.log(`${statusEmoji[comparisonResult.status]} ${comparisonResult.message}`);

        } else {
            results.push({
                pageInfo,
                url: captureResult.url,
                status: 'ERROR',
                message: captureResult.error
            });
            failureCount++;
        }

        // Delay between pages
        if (i < FORM_PAGES.length - 1) {
            await page.waitForTimeout(1000);
        }
    }

    // Generate comprehensive report
    console.log('\n📊 FORM GENERATOR MONITORING SUMMARY');
    console.log('═'.repeat(60));

    const changedPages = results.filter(r => r.status === 'CHANGES_DETECTED');
    const unchangedPages = results.filter(r => r.status === 'NO_CHANGES');
    const newBaselines = results.filter(r => r.status === 'NEW_BASELINE');
    const errors = results.filter(r => r.status === 'ERROR');

    console.log(`📈 MONITORING STATISTICS:`);
    console.log(`   • Total pages processed: ${results.length}`);
    console.log(`   • Successfully monitored: ${successCount}`);
    console.log(`   • Pages with changes: ${changedPages.length}`);
    console.log(`   • Unchanged pages: ${unchangedPages.length}`);
    console.log(`   • New baselines created: ${newBaselines.length}`);
    console.log(`   • Errors encountered: ${errors.length}`);

    if (changedPages.length > 0) {
        console.log('\n🚨 FORM GENERATOR PAGES WITH VISUAL CHANGES:');
        console.log('─'.repeat(50));

        changedPages.forEach((result, index) => {
            console.log(`\n${index + 1}. ${result.pageInfo.description.toUpperCase()}`);
            console.log(`   📂 Page: ${result.pageInfo.name}`);
            console.log(`   🔗 URL: ${result.url}`);
            console.log(`   📊 Changes: ${result.message}`);
            console.log(`   🚨 Severity: ${result.severity}`);
            console.log(`   💡 Impact: ${result.impact}`);
            console.log(`   🖼️ Diff image: diffs/${result.pageInfo.name}-diff.png`);

            // Specific recommendations for form generator
            if (result.pageInfo.name.includes('builder')) {
                console.log(`   🔧 Form builder changes detected - check drag-and-drop functionality`);
            } else if (result.pageInfo.name.includes('preview')) {
                console.log(`   👁️ Form preview changes detected - verify form rendering`);
            } else if (result.pageInfo.name.includes('dashboard')) {
                console.log(`   📊 Dashboard changes detected - check analytics and form management`);
            }
        });

        console.log('\n🔍 RECOMMENDED ACTIONS FOR FORM GENERATOR:');
        console.log('1. 🖼️ Open diff images to see exactly what changed');
        console.log('2. 🌐 Visit your form generator to verify current state');
        console.log('3. 🧪 Test critical form creation and editing workflows');
        console.log('4. 📋 Verify form templates and builder functionality');
        console.log('5. 👁️ Check form preview and submission processes');
        console.log('6. ✅ If changes are intentional, delete baselines to create new ones');
        console.log('7. 🐛 If changes are bugs, fix them and run monitoring again');

    } else if (newBaselines.length === results.length) {
        console.log('\n🆕 FORM GENERATOR BASELINE SETUP COMPLETE!');
        console.log('─'.repeat(50));
        console.log('✅ All page baselines have been created for your form generator');
        console.log('🔄 Run this test again after making changes to detect visual differences');
        console.log('💡 Recommended: Run this test after each deployment');

    } else {
        console.log('\n✅ FORM GENERATOR STATUS: ALL GOOD!');
        console.log('─'.repeat(40));
        console.log('🎉 No visual changes detected on your form generator website');
        console.log('🛡️ Your form generator UI is stable and consistent');
    }

    if (errors.length > 0) {
        console.log('\n⚠️ PAGES WITH ERRORS:');
        errors.forEach(result => {
            console.log(`   • ${result.pageInfo.description}: ${result.message}`);
        });
    }

    console.log('\n🏁 Form generator monitoring completed!');
    console.log(`📅 Next recommended run: After your next deployment`);
});